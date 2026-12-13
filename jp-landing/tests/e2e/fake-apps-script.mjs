// google-sheet/Code.gs 를 그대로 실행하기 위한 가짜 Apps Script 환경(SpreadsheetApp 등). 실제 구글에는 접속하지 않는다.
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

const CODE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../google-sheet/Code.gs");

export function fakeSheet(initial = []) {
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
      createTextFinder: (t) => ({ matchEntireCell: () => ({ findNext: () => { for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) if (String(cell(r + i, c + j)) === t) return {}; return null; } }) })
    };
    return api;
  };
  return { grid, sheet: { getLastRow: lastRow, getLastColumn: lastCol, getRange: range, setFrozenRows: () => {} } };
}

export function loadAppsScript({ secret, sheet }) {
  const ctx = {
    SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheets: () => [sheet], getSheetByName: () => sheet }) },
    LockService: { getScriptLock: () => ({ waitLock: () => {}, releaseLock: () => {} }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k === "SHARED_SECRET" ? secret : null) }) },
    ContentService: { MimeType: { JSON: "json" }, createTextOutput: (s) => ({ setMimeType: () => ({ text: s }) }) },
    JSON, String, Math, Array
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(CODE, "utf8"), ctx);
  return (contents) => JSON.parse(ctx.doPost({ postData: { contents } }).text);
}
