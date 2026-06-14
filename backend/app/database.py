# app/database.py
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy.orm import DeclarativeBase
from app.config import settings

# Create async engine
engine = create_async_engine(
    settings.DATABASE_URL,
    connect_args={"check_same_thread": False} if "sqlite" in settings.DATABASE_URL else {}
)

# Create async session factory
async_session_maker = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False
)

# Declarative base class
class Base(DeclarativeBase):
    pass

# DB dependency for routes
async def get_db():
    async with async_session_maker() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()

# Startup handler to initialize database tables and seed default data
async def init_db():
    async with engine.begin() as conn:
        # Import models so they are registered with Base
        from app.models import Email, Action, InventoryItem, Protocol, LabTask
        await conn.run_sync(Base.metadata.create_all)
    await seed_data()

async def seed_data():
    from app.models import Protocol, LabTask, InventoryItem
    from sqlalchemy import select
    
    async with async_session_maker() as session:
        # Check protocols
        p_res = await session.execute(select(Protocol))
        if not p_res.scalars().first():
            protocols = [
                Protocol(
                    name="Nose-Only Cannabinoid Smoke Exposure Routine",
                    description="Standard operating procedure for administering nose-only smoke/vapor exposure to rodent subjects in the cannabis research project.",
                    steps=[
                        "Check chamber pressure and confirm gas cylinders are securely connected.",
                        "Load the rodents into the nose-only exposure restraint tubes gently.",
                        "Adjust smoke generator feed rate to 4 puffs per minute.",
                        "Run exposure cycle for 30 minutes (activate timer).",
                        "Return rodents to home cages and wash restraint tubes."
                    ],
                    timers=[0, 0, 0, 1800, 0]
                ),
                Protocol(
                    name="RNA Isolation (TRIzol Method)",
                    description="Standard method for isolating total RNA from mammalian tissue samples for downstream qPCR analysis.",
                    steps=[
                        "Homogenize tissue samples in 1mL TRIzol reagent using the bead mill.",
                        "Incubate at room temperature for 5 minutes (activate timer).",
                        "Add 0.2mL chloroform, shake vigorously for 15 seconds, incubate for 3 mins.",
                        "Centrifuge at 12,000g for 15 minutes at 4°C (activate timer).",
                        "Transfer aqueous phase to a fresh tube, precipitate with isopropyl alcohol."
                    ],
                    timers=[0, 300, 0, 900, 0]
                ),
                Protocol(
                    name="Western Blot Membrane Blocking",
                    description="Membrane preparation routine before primary antibody incubation.",
                    steps=[
                        "Prepare 5% non-fat dry milk in TBST buffer.",
                        "Submerge nitrocellulose membrane in blocking buffer.",
                        "Place on orbital shaker and incubate at room temperature for 1 hour (activate timer).",
                        "Wash membrane 3 times with TBST for 5 minutes each (activate timer)."
                    ],
                    timers=[0, 0, 3600, 300]
                )
            ]
            session.add_all(protocols)
            
        # Check tasks
        t_res = await session.execute(select(LabTask))
        if not t_res.scalars().first():
            tasks = [
                LabTask(
                    title="Setup biosafety validation logs for autoclave room",
                    project="Compliance",
                    status="In Progress",
                    assigned_to="Alice",
                    due_date="2026-06-20"
                ),
                LabTask(
                    title="Calibrate micro-pipettes (0.5uL - 1000uL)",
                    project="Maintenance",
                    status="Pending",
                    assigned_to="Bob",
                    due_date="2026-06-25"
                ),
                LabTask(
                    title="Draft preliminary figures for NIH R01 renewal",
                    project="R01 Renewal",
                    status="Todo",
                    assigned_to="Alice",
                    due_date="2026-07-01"
                ),
                LabTask(
                    title="Prepare rodent cages for upcoming smoke exposure run",
                    project="Cannabis Project",
                    status="Todo",
                    assigned_to="Bob",
                    due_date="2026-06-18"
                )
            ]
            session.add_all(tasks)
            
        # Check inventory
        i_res = await session.execute(select(InventoryItem))
        if not i_res.scalars().first():
            items = [
                InventoryItem(
                    name="DMEM High Glucose Culture Media",
                    vendor="ThermoFisher",
                    catalog_number="11965092",
                    quantity=12,
                    price=64.50,
                    status="Received",
                    requested_by="System Seed"
                ),
                InventoryItem(
                    name="TRIzol Reagent (100mL)",
                    vendor="Invitrogen",
                    catalog_number="15596026",
                    quantity=3,
                    price=242.00,
                    status="Received",
                    requested_by="System Seed"
                ),
                InventoryItem(
                    name="Dulbecco's Phosphate Buffered Saline (DPBS)",
                    vendor="ThermoFisher",
                    catalog_number="14190144",
                    quantity=8,
                    price=42.00,
                    status="Ordered",
                    requested_by="System Seed"
                )
            ]
            session.add_all(items)
            
        await session.commit()

