class APIError(Exception):
    def __init__(self, status, code, message):
        super().__init__(message)
        self.status, self.code, self.message = status, code, message


def not_found(what="Dự án"):
    return APIError(404, "NOT_FOUND", f"{what} không tồn tại")
