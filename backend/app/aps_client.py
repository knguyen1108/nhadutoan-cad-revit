"""Autodesk Platform Services: OAuth 2-legged, OSS (signed S3 upload), Model Derivative."""
import base64
import math
import ssl
import time

import httpx

from .errors import APIError

BASE = "https://developer.api.autodesk.com"
MD = BASE + "/modelderivative/v2/designdata"
CHUNK = 10 * 1024 * 1024


class APSClient:
    def __init__(self, settings):
        self.s = settings
        self._tokens = {}
        self._ssl = ssl.create_default_context()

    @property
    def configured(self):
        return bool(self.s.client_id and self.s.client_secret)

    def token(self, scope="data:read data:write data:create bucket:create bucket:read viewables:read"):
        if not self.configured:
            raise APIError(400, "APS_NOT_CONFIGURED",
                           "Chưa cấu hình key Autodesk. Thêm vào backend/.env hoặc dùng nhà mẫu.")
        cached = self._tokens.get(scope)
        if cached and cached[1] - time.time() > 120:
            return {"access_token": cached[0], "expires_in": int(cached[1] - time.time())}
        r = httpx.post(BASE + "/authentication/v2/token", auth=(self.s.client_id, self.s.client_secret),
                       data={"grant_type": "client_credentials", "scope": scope}, timeout=30, verify=self._ssl)
        if r.status_code != 200:
            raise APIError(400, "APS_AUTH_FAILED", "Key Autodesk không hợp lệ. Kiểm tra lại backend/.env.")
        data = r.json()
        self._tokens[scope] = (data["access_token"], time.time() + data["expires_in"])
        return {"access_token": data["access_token"], "expires_in": data["expires_in"]}

    def _request(self, method, url, ok=(200, 201), **kw):
        headers = {"Authorization": "Bearer " + self.token()["access_token"], **kw.pop("headers", {})}
        r = httpx.request(method, url, headers=headers, timeout=120, verify=self._ssl, **kw)
        if r.status_code not in ok:
            raise APIError(500, "APS_ERROR", f"Autodesk trả lỗi {r.status_code}. Hãy thử lại sau.")
        return r

    def upload(self, path, object_key):
        self._request("POST", BASE + "/oss/v2/buckets", ok=(200, 409),
                      json={"bucketKey": self.s.bucket, "policyKey": "persistent"})
        url = f"{BASE}/oss/v2/buckets/{self.s.bucket}/objects/{object_key}/signeds3upload"
        parts = max(1, math.ceil(path.stat().st_size / CHUNK))
        upload_key, done = None, 0
        with path.open("rb") as f:
            while done < parts:
                params = {"firstPart": done + 1, "parts": min(25, parts - done)}
                if upload_key:
                    params["uploadKey"] = upload_key
                signed = self._request("GET", url, params=params).json()
                upload_key = signed["uploadKey"]
                for part_url in signed["urls"]:
                    httpx.put(part_url, content=f.read(CHUNK), timeout=600, verify=self._ssl).raise_for_status()
                    done += 1
        object_id = self._request("POST", url, json={"uploadKey": upload_key}).json()["objectId"]
        return base64.urlsafe_b64encode(object_id.encode()).decode().rstrip("=")

    def manifest(self, urn):
        r = self._request("GET", f"{MD}/{urn}/manifest", ok=(200, 404))
        return r.json() if r.status_code == 200 else None

    def start_job(self, urn):
        self._request("POST", f"{MD}/job", json={
            "input": {"urn": urn}, "output": {"formats": [{"type": "svf2", "views": ["2d", "3d"]}]}})

    def _ready(self, url):
        for _ in range(120):  # Autodesk trả 202 khi còn đang chuẩn bị dữ liệu
            r = self._request("GET", url, ok=(200, 202))
            if r.status_code == 200:
                return r.json()["data"]
            time.sleep(3)
        raise APIError(500, "APS_TIMEOUT", "Autodesk xử lý quá lâu. Hãy bấm Thử lại.")

    def fetch_metadata(self, urn, ext):
        views = self._ready(f"{MD}/{urn}/metadata")["metadata"]
        if not views:
            raise APIError(500, "NO_VIEWABLE", "File không có khung nhìn nào để hiển thị.")
        want = "3d" if ext == "rvt" else "2d"
        preferred = ("{3D}",) if ext == "rvt" else ("Model",)
        default = sorted(views, key=lambda v: (v["role"] != want, v["name"] not in preferred))[0]
        result = {"viewables": [{"guid": v["guid"], "name": v["name"], "role": v["role"]} for v in views],
                  "default_guid": default["guid"], "tree": [], "props": []}
        if ext == "rvt":
            url = f"{MD}/{urn}/metadata/{default['guid']}"
            result["tree"] = self._ready(url)["objects"]
            result["props"] = self._ready(url + "/properties?forceget=true")["collection"]
        return result
