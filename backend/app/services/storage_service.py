from pathlib import Path

from fastapi import HTTPException, status
from fastapi.responses import FileResponse

from app.core.config import get_settings


class StorageService:
    def __init__(self) -> None:
        self.root = Path(get_settings().local_storage_root).resolve()
        self.root.mkdir(parents=True, exist_ok=True)

    def resolve(self, file_url: str) -> Path:
        relative_path = file_url.removeprefix("/").removeprefix("storage/")
        path = (self.root / relative_path).resolve()
        if not str(path).startswith(str(self.root)):
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid resource path")
        return path

    def file_response(self, file_url: str, download_name: str) -> FileResponse:
        path = self.resolve(file_url)
        if not path.exists() or not path.is_file():
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resource file not found")
        return FileResponse(path, filename=download_name)
