// google-sheet/Code.gs 를 그대로 실행하기 위한 가짜 Apps Script 환경(여러 탭·탭 생성·정규식 찾기 지원). 실제 구글에는 접속하지 않는다.
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

const CODE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../google-sheet/Code.gs");

export function fakeSheet(name, initial = []) {
  const grid = initial.map((r) => r.slice());
  const lastRow = () => { for (let i = grid.length; i > 0; i--) if (grid[i - 1].some((v) => v !== "")) return i; return 0; };
  const lastCol = () => grid.reduce((m, r) => { let c = r.length; while (c > 0 && r[c - 1] === "") c--; return Math.max(m, c); }, 0);
  const cell = (r, c) => (grid[r - 1]?.[c - 1] ?? "");
  const put = (r, c, v) => { while (grid.length < r) grid.push([]); const row = grid[r - 1]; while (row.length < c) row.push(""); row[c - 1] = v; };
  const range = (r, c, nr = 1, nc = 1) => {
    const api = {
      getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => cell(r + i, c + j))),
      setValues: (vals) => { vals.forEach((row, i) => row.forEach((v, j) => put(r + i, c + j, v))); return api; },
      setValue: (v) => { put(r, c, v); return api; },
      setFontWeight: () => api, setNumberFormat: () => api,
      createTextFinder: (t) => {
        let regex = false, whole = false;
        const f = {
          useRegularExpression: (b) => { regex = b; return f; },
          matchEntireCell: (b) => { whole = b; return f; },
          findNext: () => {
            for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) {
              const v = String(cell(r + i, c + j));
              if (regex ? new RegExp(whole ? `^(?:${t})$` : t).test(v) : whole ? v === t : v.includes(t)) return {};
            }
            return null;
          }
        };
        return f;
      }
    };
    return api;
  };
  return { grid, sheet: { getName: () => name, getLastRow: lastRow, getLastColumn: lastCol, getRange: range, setFrozenRows: () => {} } };
}

export function fakeSpreadsheet(tabs) {
  const sheets = tabs.map(([n, g]) => fakeSheet(n, g));
  const ss = {
    getSheets: () => sheets.map((s) => s.sheet),
    getSheetByName: (n) => sheets.find((s) => s.sheet.getName() === n)?.sheet ?? null,
    insertSheet: (n) => { const s = fakeSheet(n); sheets.push(s); return s.sheet; }
  };
  return { ss, grid: (n) => sheets.find((s) => s.sheet.getName() === n)?.grid, names: () => sheets.map((s) => s.sheet.getName()) };
}

export function loadAppsScript({ secret, ss }) {
  const ctx = {
    SpreadsheetApp: { getActiveSpreadsheet: () => ss },
    LockService: { getScriptLock: () => ({ waitLock: () => {}, releaseLock: () => {} }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k === "SHARED_SECRET" ? secret : null) }) },
    ContentService: { MimeType: { JSON: "json" }, createTextOutput: (s) => ({ setMimeType: () => ({ text: s }) }) },
    JSON, String, Math, Array
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(CODE, "utf8"), ctx);
  return (contents) => JSON.parse(ctx.doPost({ postData: { contents } }).text);
}
