import os
from typing import List, Optional

from openai import OpenAI

from app.domain.interfaces import EmbeddingProvider, LLMProvider


class OpenAIClientHolder:
    """Shared client lifecycle manager so API key updates stay synchronized."""

    def __init__(self, api_key: str) -> None:
        self._api_key = api_key
        self._client: Optional[OpenAI] = None
        self._init_client()

    def _init_client(self) -> None:
        key = self._api_key or os.getenv("OPENAI_API_KEY", "")
        if not key:
            self._client = None
            return
        try:
            self._client = OpenAI(api_key=key)
        except Exception as exc:
            self._client = None
            print(f"Error initializing OpenAI client: {exc}")

    @property
    def client(self) -> Optional[OpenAI]:
        return self._client

    @property
    def is_ready(self) -> bool:
        return bool(self._api_key or os.getenv("OPENAI_API_KEY"))

    def update_api_key(self, api_key: str) -> None:
        self._api_key = api_key
        self._init_client()


class OpenAIEmbeddingProvider(EmbeddingProvider):
    """OpenAI implementation of EmbeddingProvider."""

    def __init__(
        self,
        holder: OpenAIClientHolder,
        model: str = "text-embedding-3-large",
        dimensions: int = 3072,
    ) -> None:
        self._holder = holder
        self._model = model
        self._dimensions = dimensions

    @property
    def model_name(self) -> str:
        return self._model

    @property
    def dimensions(self) -> int:
        return self._dimensions

    def embed(self, text: str) -> List[float]:
        client = self._holder.client
        if client is None:
            raise RuntimeError(
                "OpenAI client not initialized. Check your OPENAI_API_KEY."
            )
        response = client.embeddings.create(model=self._model, input=text)
        return response.data[0].embedding


class OpenAILLMProvider(LLMProvider):
    """OpenAI implementation of LLMProvider."""

    def __init__(
        self,
        holder: OpenAIClientHolder,
        default_model: str = "gpt-4o",
    ) -> None:
        self._holder = holder
        self._default_model = default_model

    @property
    def default_model(self) -> str:
        return self._default_model

    @property
    def is_ready(self) -> bool:
        return self._holder.is_ready

    def update_api_key(self, api_key: str) -> None:
        self._holder.update_api_key(api_key)

    def generate(
        self,
        prompt: str,
        system_prompt: Optional[str] = None,
        model: Optional[str] = None,
        temperature: float = 0.2,
        max_tokens: Optional[int] = None,
    ) -> str:
        client = self._holder.client
        if client is None:
            raise RuntimeError(
                "OpenAI client is not initialized. Please verify your OPENAI_API_KEY."
            )

        messages = []
        if system_prompt:
            messages.append({"role": "system", "content": system_prompt})
        messages.append({"role": "user", "content": prompt})

        kwargs = {
            "model": model or self._default_model,
            "messages": messages,
            "temperature": temperature,
        }
        if max_tokens is not None:
            kwargs["max_tokens"] = max_tokens

        completion = client.chat.completions.create(**kwargs)
        return completion.choices[0].message.content or ""
