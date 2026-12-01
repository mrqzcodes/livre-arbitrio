"""Identificador da instalação: UUID v4 aleatório no cabeçalho X-Instalacao.

Só valida o formato. Não guarda nem conta nada (contadores: issue #124).
"""

from uuid import UUID

from fastapi import Header, HTTPException


def instalacao(x_instalacao: str | None = Header(default=None)) -> str:
    if x_instalacao is not None:
        try:
            uuid = UUID(x_instalacao)
        except ValueError:
            uuid = None
        if uuid is not None and uuid.version == 4 and str(uuid) == x_instalacao.lower():
            return str(uuid)
    raise HTTPException(status_code=400, detail="Instalação inválida.")
