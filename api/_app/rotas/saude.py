from fastapi import APIRouter

router = APIRouter()


@router.get("/saude")
def saude() -> dict[str, bool]:
    return {"ok": True}
