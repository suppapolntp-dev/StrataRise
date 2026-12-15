# 04. OOP, Junior-Friendly Code & Zero-Hardcode Plan (`StrataRise`)

> **Reference:** [04-oop-clean-architecture-rules.md](file:///D:/DevProject/Project/gemini%20skill/fullstack-blueprint-skill/references/04-oop-clean-architecture-rules.md)  
> **Scope:** แผนมาตรฐานการเขียนโค้ดสำหรับทั้ง Backend (C# .NET 10) และ Frontend ของโปรเจกต์ `StrataRise`  
> **Core Goal:** โค้ดอ่านจากบนลงล่างเข้าใจทันทีระดับ Junior, ไม่มี Logic ซ่อนหลายชั้น, ห้าม Hardcode ทุกระดับ และไม่สร้าง Abstraction เกินจำเป็น

---

## 1. Junior-Friendly & Straightforward Code Plan

ทุก Handler, Service และ Component ต้องเขียนแบบ **Explicit Step-by-Step Flow**:
1. ดึงข้อมูลจาก DB / API
2. เช็กเงื่อนไข `if` ด้วย Early Return (Guard Clauses)
3. คำนวณหรือเรียก Domain Method ทีละขั้นด้วยชื่อตัวแปรเต็มคำ (เช่น `remainingQuota`, `effectiveDate`)
4. บันทึกและคืนผลลัพธ์

### กฎห้ามทำ vs มาตรฐานที่ต้องใช้
| สิ่งที่ห้ามทำ (Review Blocker) | มาตรฐานที่ต้องเขียนใน `StrataRise` |
| :--- | :--- |
| Chain `.Aggregate()` / `.reduce()` ซ้อนหลายชั้น | ใช้ `foreach` / `for` เติมใส่ `Dictionary` / `List` ตรงๆ |
| `ISpecification<T>`, `KeyedStrategyFactory`, Reflection, Expression Trees | ใช้ Helper Method ตรงๆ หรือ `switch` ในไฟล์เดียว |
| Generic State Wrapper (`createTableState<TFilter, TItem, TSort>()`) | ประกาศ State แยกตัวแปรชัดๆ (`isLoading`, `items`, `totalCount`, `errorMessage`) |

> **Project Override (`StrataRise`):** อนุญาตให้ใช้ Nested Ternary (`a ? b : c ? d : e`) ได้ในเคสสั้นๆ ที่อ่านแล้วเข้าใจทันที แต่ถ้าเงื่อนไขยาวหรือมี Side Effect ให้แยกเป็น `if / else` หรือ `switch` ตามปกติ

---

## 2. Zero-Hardcode Plan (ครบทั้ง 5 ชั้น)

| Layer | สิ่งที่ห้าม Hardcode | แผนที่ต้องวางใน `StrataRise` |
| :--- | :--- | :--- |
| **Backend Business Rules** | อัตราค่าธรรมเนียม, โควตา, เรตคำนวณในโค้ด หรือ `if/switch` | เก็บในตาราง Configuration ของ PostgreSQL (มีวันที่มีผลบังคับใช้) |
| **Backend Infra & Auth** | Connection String, Token Lifetime, Rate Limit, Proxy IPs | อ่านผ่าน `IOptions<AppSettings>` จาก `.env` / `.env.local` / OS Env + `ValidateOnStart()` |
| **RBAC & Roles** | `if (user.Role == "Admin")` กระจายตาม Service/Controller | ตรวจผ่าน Dynamic Permission Keys (เช่น `[RequirePermission("...")]`) ผูกใน `role_permissions` |
| **Frontend Config & Labels** | URL Backend, Page Sizes (`[10, 20, 50]`), ข้อความสถานะลอยๆ | อ่านจาก Runtime `APP_CONFIG` และ Shared Constants / API Dictionaries |
| **Database Schemas** | Magic Integers (`status = 1`, `type = 2`) | ใช้ Semantic String Codes ที่ตรงกับ Domain Enum + `CHECK` Constraint / Lookup FK |

---

## 3. Backend OOP & Rich Domain Modeling Plan (C# .NET)

### 3.1 Rich Domain Entities (ห้าม Anemic Model)
- ทุก Property ใช้ `private set;` หรือ `protected set;` ห้ามเปิด `public set;` ให้ชั้นนอกแก้สถานะมั่ว
- บังคับสร้างผ่าน `Create(...)` Static Factory หรือ Constructor ที่ตรวจ Invariants ทันที
- การเปลี่ยนสถานะ (State Transition) ต้องผ่าน Method ของ Entity เท่านั้น (เช่น `order.Cancel(actorId)` ตรวจสถานะเดิมก่อนเปลี่ยน)

### 3.2 Simple OOP Patterns
- **Simple Service & Helper Methods:** ถ้ามีสูตรคำนวณหลายแบบ ให้แยกเป็น Private/Helper Method หรือ Simple Service Class แล้วเลือกด้วย `switch` ชัดๆ
- **Direct Query Helpers:** เงื่อนไข Query ที่ใช้ซ้ำให้เขียนเป็น Named Helper Method (เช่น `WhereActiveInScope(...)`) ห้ามสร้าง `Specification<T>`
- **Simple Value Objects:** แนวคิดที่มีกฎเฉพาะตัว (เช่น `DateRange` ตรวจ `Start <= End`, `Money` เก็บ `Amount` + `Currency`) ให้ห่อด้วย Value Object เรียบง่าย

---

## 4. Clean Architecture & Pragmatic CQRS Plan

1. **Strict Inward Dependency:** `Domain` -> `Application` -> `Infrastructure` -> `WebApi` (ตามแผน `02-backend-architecture-plan.md`)
2. **Pragmatic CQRS Separation (แยก Read กับ Write ชัดเจน):**
   - **Commands (Write):** โหลด Rich Domain Entity แบบ Tracking ภายใต้ Transaction -> เรียก Domain Method -> `SaveChangesAsync()`
   - **Queries (Read):** ใช้ `AsNoTracking()` และ Projection (`.Select(x => new ...Dto(...))`) ลง Response DTO โดยตรง ห้ามโหลด Entity เต็มก้อนมา Map ทิ้ง
3. **Thin Methods & Shallow Nesting:** ใช้ Early Return ลด `if` ซ้อน, 1 Method รับผิดชอบ 1 งาน

---

## 5. Frontend OOP & Shared Component Plan

1. **Smart vs Dumb Separation:**
   - **Smart (`features/*/pages/`):** เรียก `data-access` Services, คุม Route Params, ถือ Explicit State แล้วส่งลงลูก
   - **Dumb (`shared/ui/*`, `features/*/ui/`):** รับ Props/Inputs และส่ง Events/Callbacks กลับเท่านั้น ห้ามเรียก HTTP Client หรือ Feature Service
2. **Composition Over Boolean-Prop Explosion:** ใช้ Slot / Children / Custom Template แทน Prop แบบ `showExport`, `showFilter`, `isCompact`
3. **Standard `state-container`:** ทุกหน้าที่มี Async Data ต้องห่อด้วย Shared `state-container` (`isLoading`, `isEmpty`, `errorMessage`, `onRetry`)
4. **Direct Helpers:** สร้างเฉพาะฟังก์ชันตรงๆ เช่น `buildPaginationParams(...)` และ `applyProblemDetailsErrors(...)`

---

## 6. Local-First / Extract-on-Reuse Governance Plan

| ขอบเขตการใช้งาน | กฎการจัดวาง | ตำแหน่งใน `StrataRise` |
| :--- | :--- | :--- |
| **ใช้ไฟล์เดียว / Feature เดียว** | เก็บไว้ใน Feature นั้นเลย ไม่ต้องย้ายเข้าของกลาง | `Application/Features/<Feature>/`, `frontend/features/<module>/` |
| **ใช้ซ้ำข้ามหลาย Feature** | ดึงออกมาไว้จุดเดียว ห้าม Copy-Paste หรือสร้างชื่อซ้ำ | Backend: `Domain/Common/`, `Application/Common/`<br>Frontend: `shared/utils/`, `src/styles/` |

---

## 7. Code Review Checklist (ใช้ตรวจก่อนปิดทุก Feature)

- [ ] อ่านจากบนลงล่างได้โดยไม่ต้องกด F12 ข้ามเกิน 2 ชั้น (ไม่มี Generic/Factory/Spec ท่ายาก)
- [ ] ไม่มี Magic Number, Hardcoded Role String, หรือ Hardcoded Config ในโค้ด
- [ ] Entity คุม State Machine ด้วย Method ของตัวเอง (ไม่มี `public set;` เปิดโล่ง)
- [ ] Read Query ใช้ `AsNoTracking()` + Projection ลง DTO โดยตรง
- [ ] ไม่มี Helper ชื่อซ้ำหรือ Logic ซ้ำระหว่าง Feature (ใช้หลัก Local-First / Extract-on-Reuse)
