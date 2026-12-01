"""API do Livre Arbítrio.

Nenhum conteúdo de requisição vai para log, resposta de erro ou URL.
Não há middleware que leia o corpo; os erros devolvem mensagem fixa.
"""

from fastapi import FastAPI, Request
from fastapi.exceptions import HTTPException, RequestValidationError
from fastapi.responses import JSONResponse

from app.rotas import saude

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
app.include_router(saude.router, prefix="/api/v1")


@app.exception_handler(RequestValidationError)
async def entrada_invalida(_: Request, __: RequestValidationError) -> JSONResponse:
    return JSONResponse({"erro": "Entrada inválida."}, status_code=422)


@app.exception_handler(HTTPException)
async def erro_http(_: Request, e: HTTPException) -> JSONResponse:
    # detail só vem de mensagens fixas do código.
    return JSONResponse({"erro": e.detail}, status_code=e.status_code)


@app.exception_handler(Exception)
async def erro_interno(_: Request, __: Exception) -> JSONResponse:
    return JSONResponse({"erro": "Erro interno."}, status_code=500)
