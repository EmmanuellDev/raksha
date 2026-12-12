
from app.models import Family
from app.repositories.base import BaseRepository


class FamilyRepository(BaseRepository):
    def get(self, family_id: int) -> Family | None:
        return self._session.get(Family, family_id)

    def add(self, family: Family) -> Family:
        self._session.add(family)
        self._session.flush()
        return family
