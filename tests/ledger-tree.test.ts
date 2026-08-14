import type { FlatLedgerRow } from "../src/modules/ledger-tree/model.js";
import { describe, expect, it } from "vitest";
import { buildLedgerTree } from "../src/modules/ledger-tree/service.js";

describe("Ledger Tree O(N) Building Algorithm", () => {
  it("should transform flat SQL ledger rows into a 5-level nested JSON tree", () => {
    const mockFlatRows: FlatLedgerRow[] = [
      {
        MCODE: "1000",
        MGROUP: "ASSETS",
        GCODE: "1100",
        GRP: "CURRENT ASSETS",
        SCODE: "1110",
        SGROUP: "CASH & BANK",
        DIV_CODE: "CAP",
        ACCOUNTCODE: "11101",
        ACCOUNTDESC: "PETTY CASH",
        MONTH: "JAN",
        DOCNO: 101,
        DOCDATE: "2025-01-15",
        NARRATION: "Initial Deposit",
        SLEDCODE: "S01",
        SLEDDESC: "MAIN CASH COUNTER",
        DR: 1500,
        CR: 200,
      },
      {
        MCODE: "1000",
        MGROUP: "ASSETS",
        GCODE: "1100",
        GRP: "CURRENT ASSETS",
        SCODE: "1110",
        SGROUP: "CASH & BANK",
        DIV_CODE: "CAP",
        ACCOUNTCODE: "11102",
        ACCOUNTDESC: "BANK OF AMERICA",
        MONTH: "JAN",
        DOCNO: 102,
        DOCDATE: "2025-01-16",
        NARRATION: "Wire Transfer",
        SLEDCODE: null,
        SLEDDESC: null,
        DR: 5000,
        CR: 0,
      },
    ];

    const tree = buildLedgerTree(mockFlatRows);

    // 1. Root level check
    expect(tree).toHaveLength(1);
    const mainGroupNode = tree[0]!;
    expect(mainGroupNode.code).toBe("1000");
    expect(mainGroupNode.name).toBe("ASSETS");
    expect(mainGroupNode.dr).toBe(6500); // 1500 + 5000
    expect(mainGroupNode.cr).toBe(200);

    // 2. Group level check
    expect(mainGroupNode.children).toHaveLength(1);
    const groupNode = mainGroupNode.children![0]!;
    expect(groupNode.code).toBe("1100");
    expect(groupNode.name).toBe("CURRENT ASSETS");

    // 3. Sub Group level check
    expect(groupNode.children).toHaveLength(1);
    const subGroupNode = groupNode.children![0]!;
    expect(subGroupNode.code).toBe("1110");
    expect(subGroupNode.name).toBe("CASH & BANK");

    // 4. Accounts level check
    expect(subGroupNode.children).toHaveLength(2);
    expect(subGroupNode.children![0]!.name).toBe("PETTY CASH");
    expect(subGroupNode.children![1]!.name).toBe("BANK OF AMERICA");

    // 5. Sub-ledger level check on first account
    const pettyCashAccNode = subGroupNode.children![0]!;
    expect(pettyCashAccNode.children).toHaveLength(1);
    expect(pettyCashAccNode.children![0]!.name).toBe("MAIN CASH COUNTER");
  });
});
