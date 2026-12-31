from typing import Optional
from pydantic import BaseModel


class UpdateConfigRequest(BaseModel):
    database_url: Optional[str] = None
    openai_api_key: Optional[str] = None
