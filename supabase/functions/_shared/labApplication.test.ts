// BRAND-ER LAB 신청 검증 단위 테스트.
// 실행: deno test --no-lock --allow-net=jsr.io supabase/functions/_shared/labApplication.test.ts

import { assert, assertEquals } from "jsr:@std/assert@1";
import {
  LAB_CONSENT_DOCUMENTS, normalizeInstagramId, normalizeLabPhone, validateLabApplication, validateLabConsents,
} from "./labApplication.ts";

const valid = {
  applicantName: "  홍길동 ",
  phone: "010-1234-5678",
  email: " Gil@Example.com ",
  instagramId: "@Gil.Dong_",
  filmingAvailability: "discuss",
};

const consents = (overrides: Record<string, boolean> = {}) =>
  LAB_CONSENT_DOCUMENTS.map((doc) => ({ key: doc.key, version: doc.version, agreed: overrides[doc.key] ?? true }));

Deno.test("normalizes a valid application for storage", () => {
  const result = validateLabApplication(valid);
  assert(result.ok);
  assertEquals(result.value, {
    applicantName: "홍길동",
    phone: "01012345678",
    email: "gil@example.com",
    instagramId: "gil.dong_",
    filmingAvailability: "discuss",
  });
});

Deno.test("instagram id is accepted with or without @ and as a profile URL", () => {
  assertEquals(normalizeInstagramId("brand_er"), "brand_er");
  assertEquals(normalizeInstagramId("@brand_er"), "brand_er");
  assertEquals(normalizeInstagramId(" @@Brand.ER "), "brand.er");
  assertEquals(normalizeInstagramId("https://www.instagram.com/brand.er/?hl=ko"), "brand.er");
  assertEquals(normalizeInstagramId("brand..er"), null);
  assertEquals(normalizeInstagramId(".brand"), null);
  assertEquals(normalizeInstagramId("브랜더"), null);
  assertEquals(normalizeInstagramId("a".repeat(31)), null);
});

Deno.test("phone accepts Korean mobile numbers only", () => {
  assertEquals(normalizeLabPhone("+82 10-1234-5678"), "01012345678");
  assertEquals(normalizeLabPhone("011-123-4567"), "0111234567");
  assertEquals(normalizeLabPhone("02-123-4567"), null);
});

Deno.test("removed fields (garment, design, images, purpose, future production) never block an application", () => {
  const result = validateLabApplication({
    ...valid, garmentTypes: [], garmentTypeOther: "", designDescription: "", size: "", sizeOther: "", purpose: "", reason: "", futureProduction: "",
  });
  assert(result.ok);
  assertEquals(Object.keys(result.value).sort(), ["applicantName", "email", "filmingAvailability", "instagramId", "phone"]);
});

Deno.test("rejects missing required fields", () => {
  const result = validateLabApplication({ filmingAvailability: "maybe" });
  assert(!result.ok);
  for (const field of ["applicantName", "phone", "email", "instagramId", "filmingAvailability"]) {
    assert(field in result.errors, field);
  }
});

Deno.test("instagram is required", () => {
  const noInstagram = validateLabApplication({ ...valid, instagramId: "" });
  assert(!noInstagram.ok);
  assertEquals(Object.keys(noInstagram.errors), ["instagramId"]);
  const bad = validateLabApplication({ ...valid, instagramId: "브랜더" });
  assert(!bad.ok);
  assert(bad.errors.instagramId);
});

Deno.test("optional filming / marketing consents may be declined, required ones may not", () => {
  assert(validateLabConsents(consents({ marketing: false })).ok);
  assert(validateLabConsents(consents({ filming: false, marketing: false })).ok);
  assert(!validateLabConsents(consents({ privacy: false })).ok);
  assert(!validateLabConsents(consents({ participation: false })).ok);
  assert(!validateLabConsents(consents().slice(1)).ok);
  assert(!validateLabConsents(consents().map((c) => ({ ...c, version: "old" }))).ok);
  assert(!validateLabConsents([...consents(), consents()[0]]).ok);
});
