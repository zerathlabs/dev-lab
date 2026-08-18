import type { FlatLedgerRow, LedgerTreeResponse, TreeNode } from "./model.js";
import { oracleDb, withDbRetry } from "@dev-lab/db";
import { sql } from "kysely";

/**
 * High-performance O(N) single-pass tree builder using Hash Map lookup.
 */
export function buildLedgerTree(rows: FlatLedgerRow[]): TreeNode[] {
  const roots: TreeNode[] = [];
  const nodeMap = new Map<string, TreeNode>();

  for (const r of rows) {
    const dr = Number(r.DR || 0);
    const cr = Number(r.CR || 0);
    // Level 1: Main Group (MCODE)
    const mKey = `M_${r.MCODE}`;
    let mNode = nodeMap.get(mKey);
    if (!mNode) {
      mNode = {
        id: mKey,
        code: r.MCODE,
        name: r.MGROUP,
        type: "maingroup",
        dr: 0,
        cr: 0,
        children: [],
      };
      nodeMap.set(mKey, mNode);
      roots.push(mNode);
    }
    mNode.dr += dr;
    mNode.cr += cr;
    // Level 2: Group (GCODE)
    const gKey = `G_${r.MCODE}_${r.GCODE}`;
    let gNode = nodeMap.get(gKey);
    if (!gNode) {
      gNode = {
        id: gKey,
        code: r.GCODE,
        name: r.GRP,
        type: "group",
        dr: 0,
        cr: 0,
        children: [],
      };
      nodeMap.set(gKey, gNode);
      mNode.children?.push(gNode);
    }
    gNode.dr += dr;
    gNode.cr += cr;
    // Level 3: Sub Group (SCODE)
    const sgKey = `SG_${r.MCODE}_${r.GCODE}_${r.SCODE}`;
    let sgNode = nodeMap.get(sgKey);
    if (!sgNode) {
      sgNode = {
        id: sgKey,
        code: r.SCODE,
        name: r.SGROUP,
        type: "subgroup",
        dr: 0,
        cr: 0,
        children: [],
      };
      nodeMap.set(sgKey, sgNode);
      gNode.children?.push(sgNode);
    }
    sgNode.dr += dr;
    sgNode.cr += cr;
    // Level 4: Account (ACCOUNTCODE)
    const accKey = `ACC_${r.MCODE}_${r.GCODE}_${r.SCODE}_${r.ACCOUNTCODE}`;
    let accNode = nodeMap.get(accKey);
    if (!accNode) {
      accNode = {
        id: accKey,
        code: r.ACCOUNTCODE,
        name: r.ACCOUNTDESC,
        type: "account",
        dr: 0,
        cr: 0,
        children: [],
      };
      nodeMap.set(accKey, accNode);
      sgNode.children?.push(accNode);
    }
    accNode.dr += dr;
    accNode.cr += cr;
    // Level 5: Sub-Ledger (SLEDCODE) - optional
    if (r.SLEDCODE) {
      const sledKey = `SLED_${accKey}_${r.SLEDCODE}`;
      let sledNode = nodeMap.get(sledKey);
      if (!sledNode) {
        sledNode = {
          id: sledKey,
          code: r.SLEDCODE,
          name: r.SLEDDESC || r.SLEDCODE,
          type: "sledger",
          dr: 0,
          cr: 0,
        };
        nodeMap.set(sledKey, sledNode);
        accNode.children?.push(sledNode);
      }
      sledNode.dr += dr;
      sledNode.cr += cr;
    }
  }
  return roots;
}

export async function fetchLedgerTree(): Promise<LedgerTreeResponse> {
  const result = await withDbRetry(() =>
    sql<FlatLedgerRow>`
    SELECT DISTINCT 
      g1.group1code mcode, g1.group1desc mgroup, g2.group2code gcode, g2.group2desc grp, g3.group3code scode, g3.group3desc sgroup,
      l1.div_code, L1.ACCOUNTCODE, a.accountdesc, CASE WHEN NVL(l1.OPBAL,'N')='Y' THEN 'OPB' ELSE TO_CHAR(L1.docdate,'MON') END month,
      l1.docno, l1.docdate, l1.narration, l1.sledcode, s.sleddesc,
      SUM(NVL(L1.DR,0)) dr, SUM(NVL(L1.CR,0)) cr
    FROM ACTLEDGER L1, acmaccount a, ACMSLEDGER S, acmgroup1 g1, acmgroup2 g2, acmgroup3 g3
    WHERE L1.COMP_CODE='CAP'
      AND L1.yearcode=2025
      AND L1.INTDOCNO > 0
      AND L1.STATUS = 2 
      AND TRUNC(L1.DOCDATE) <= '31-DEC-2025'
      AND l1.comp_code = a.comp_code
      AND l1.div_code = a.div_code
      AND l1.accountcode = a.accountcode
      AND S.comp_code(+) = L1.comp_code
      AND S.div_code(+) = L1.div_code
      AND S.accountcode(+) = L1.accountcode
      AND S.SLEDCODE(+) = L1.SLEDCODE
      AND g1.comp_code = a.comp_code
      AND g1.div_code = a.div_code
      AND g2.comp_code = G1.comp_code
      AND g2.div_code = G1.div_code
      AND g3.comp_code = g1.comp_code
      AND g3.div_code = G1.div_code
      AND a.group1code = g1.group1code
      AND a.group2code = g2.group2code
      AND a.group3code = g3.group3code
    GROUP BY g1.group1code, g1.group1desc, g2.group2code, g2.group2desc, g3.group3code, g3.group3desc,
      l1.div_code, L1.ACCOUNTCODE, a.accountdesc, l1.docno, l1.docdate, l1.narration, l1.sledcode, s.sleddesc,
      CASE WHEN NVL(l1.OPBAL,'N')='Y' THEN 'OPB' ELSE TO_CHAR(L1.docdate,'MON') END
  `.execute(oracleDb),
  );
  const tree = buildLedgerTree(result.rows);
  return {
    success: true,
    totalRawRows: result.rows.length,
    totalRoots: tree.length,
    data: tree,
  };
}
