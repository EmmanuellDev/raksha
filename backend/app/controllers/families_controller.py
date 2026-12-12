from sqlalchemy.orm import Session

from app.models import User
from app.repositories.family_repository import FamilyRepository
from app.schemas.family import FamilyOut
from app.services.family_service import FamilyService
from app.services.ownership_service import OwnershipService


def get_family(family_id: int, user: User, session: Session) -> FamilyOut:
    family = FamilyService(FamilyRepository(session)).get_family(family_id)
    OwnershipService().ensure_family_access(user, family.id)
    return FamilyOut.model_validate(family)
