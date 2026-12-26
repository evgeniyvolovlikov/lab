from typing import Literal

from pydantic import BaseModel


class HealthResponse(BaseModel):
    status: Literal["ok"]
    source: Literal["backend"]


class AppInfoResponse(BaseModel):
    name: str
    version: str
