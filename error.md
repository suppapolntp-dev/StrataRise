# Error Analysis & Prevention Log

<!-- ERROR_ENTRIES_START -->

## [2026-12-16 03:53] CS7036 PagedResult Positional Record & CS0234 UnitTests Layer Reference

- **จุดที่เกิด (Location):** `backend/src/StrataRise.Infrastructure/Persistence/Repositories/PlatformManagementRepository.cs` และ `backend/tests/StrataRise.UnitTests/Slice0AuthSecurityTests.cs`
- **อาการ / ข้อความ Error:**
  > `error CS7036: There is no argument given that corresponds to the required parameter 'Items' of 'PagedResult<TenantSummaryViewModel>.PagedResult(...)'` และ `error CS0234: The type or namespace name 'Infrastructure' does not exist in the namespace 'StrataRise'`
- **วิเคราะห์สาเหตุ (Root Cause):** `PagedResult<T>` ถูกนิยามเป็น positional `record` ที่ต้องส่งค่าผ่าน constructor arguments ไม่ใช่ object initializer และ `StrataRise.UnitTests.csproj` อ้างอิงเฉพาะ `Domain` กับ `Application` (ไม่ผูก `Infrastructure`)
- **วิธีแก้ (Resolution):** เปลี่ยนการสร้าง `PagedResult<TenantSummaryViewModel>` เป็น positional constructor และย้ายการทดสอบ `Infrastructure` (`Pbkdf2PasswordHasher`) ออกจาก `UnitTests` ให้เหลือเฉพาะ Domain/Application tests แล้วรัน `dotnet test StrataRise.slnx --no-restore` ผ่าน 13/13
- **แนวทางเลี่ยงในครั้งหน้า (Prevention Rule):** เช็ก signature ของ `PagedResult<T>` ก่อนสร้างใน Repository และแยกเทสต์ `Infrastructure` ไปไว้ใน `IntegrationTests` เสมอ

## [2026-12-15 10:37] CS1061 Missing Microsoft.Extensions.Options.DataAnnotations in Infrastructure

- **จุดที่เกิด (Location):** `backend/src/StrataRise.Infrastructure/DependencyInjection.cs`
- **อาการ / ข้อความ Error:**
  > `error CS1061: 'OptionsBuilder<AppSettings>' does not contain a definition for 'ValidateDataAnnotations'`
- **วิเคราะห์สาเหตุ (Root Cause):** `StrataRise.Infrastructure` ติดตั้งเฉพาะ `Microsoft.Extensions.Options.ConfigurationExtensions` (สำหรับ `.Bind(...)`) แต่เมธอด `.ValidateDataAnnotations()` สำหรับ Fail-Fast Startup Validation อยู่ในแพ็กเกจ `Microsoft.Extensions.Options.DataAnnotations`
- **วิธีแก้ (Resolution):** ติดตั้ง `Microsoft.Extensions.Options.DataAnnotations` (v11.0.1) ใน `StrataRise.Infrastructure.csproj` และลบ `Microsoft.Extensions.DependencyInjection.Abstractions` ที่ซ้ำซ้อนใน .NET 11 ออก (แก้ warning `NU1510`) แล้วรัน `dotnet test StrataRise.slnx` ผ่านทั้งหมด (`UnitTests`: 5/5)
- **แนวทางเลี่ยงในครั้งหน้า (Prevention Rule):** ทุกครั้งที่ใช้ `.ValidateDataAnnotations()` คู่กับ `.ValidateOnStart()` ในโปรเจกต์ `classlib` ให้ติดตั้ง `Microsoft.Extensions.Options.DataAnnotations` พร้อม `Microsoft.Extensions.Options.ConfigurationExtensions` ทันที

## [2026-12-13 05:50] CS1061 Missing Microsoft.Extensions.Configuration and Options.ConfigurationExtensions in Infrastructure

- **จุดที่เกิด (Location):** `backend/src/StrataRise.Infrastructure/Options/DotEnvLoader.cs` และ `DependencyInjection.cs`
- **อาการ / ข้อความ Error:**
  > `error CS1061: 'IConfigurationBuilder' does not contain a definition for 'AddInMemoryCollection'` และ `error CS1061: 'OptionsBuilder<AppSettings>' does not contain a definition for 'Bind'`
- **วิเคราะห์สาเหตุ (Root Cause):** `StrataRise.Infrastructure` ติดตั้งเฉพาะ `Microsoft.Extensions.Configuration.Abstractions` (มีแค่ interface) แต่ไม่ได้ติดตั้ง `Microsoft.Extensions.Configuration` (ที่มี `AddInMemoryCollection`) และ `Microsoft.Extensions.Options.ConfigurationExtensions` (ที่มี `.Bind(IConfiguration)`)
- **วิธีแก้ (Resolution):** ติดตั้ง `Microsoft.Extensions.Configuration` และ `Microsoft.Extensions.Options.ConfigurationExtensions` ใน `StrataRise.Infrastructure.csproj` แล้วรัน `dotnet test` ซ้ำ
- **แนวทางเลี่ยงในครั้งหน้า (Prevention Rule):** สำหรับ `Infrastructure` ที่ใช้ `IOptions<T>.Bind(...)` และ `AddInMemoryCollection` ต้องติดตั้ง `Microsoft.Extensions.Configuration` และ `Microsoft.Extensions.Options.ConfigurationExtensions` ไม่ใช่แค่ `.Abstractions`

## [2026-12-13 05:49] CS0234/CS0246 Missing Microsoft.Extensions.DependencyInjection.Abstractions in Application

- **จุดที่เกิด (Location):** `backend/src/StrataRise.Application/DependencyInjection.cs`
- **อาการ / ข้อความ Error:**
  > `error CS0234: The type or namespace name 'Extensions' does not exist in the namespace 'Microsoft'` และ `error CS0246: The type or namespace name 'IServiceCollection' could not be found`
- **วิเคราะห์สาเหตุ (Root Cause):** โปรเจกต์ `StrataRise.Application` ถูกสร้างด้วย template `classlib` ซึ่งไม่ได้อ้างอิง ASP.NET Core framework หรือแพ็กเกจ `Microsoft.Extensions.DependencyInjection.Abstractions` แต่ `DependencyInjection.cs` เรียกใช้ `IServiceCollection`
- **วิธีแก้ (Resolution):** ติดตั้งแพ็กเกจ `Microsoft.Extensions.DependencyInjection.Abstractions` ใน `StrataRise.Application.csproj` แล้วรัน `dotnet test` ซ้ำจน Build และ Test ผ่านทั้งหมด
- **แนวทางเลี่ยงในครั้งหน้า (Prevention Rule):** ทุกครั้งที่สร้าง `classlib` Layer (`Application`, `Infrastructure`) และเขียน `DependencyInjection.cs` ให้เพิ่ม `Microsoft.Extensions.DependencyInjection.Abstractions` ในขั้นตอน scaffold ทันที
