export type FlatLedgerRow = {
  MCODE: string;
  MGROUP: string;
  GCODE: string;
  GRP: string;
  SCODE: string;
  SGROUP: string;
  DIV_CODE: string;
  ACCOUNTCODE: string;
  ACCOUNTDESC: string;
  MONTH: string;
  DOCNO: number | null;
  DOCDATE: string | null;
  NARRATION: string | null;
  SLEDCODE: string | null;
  SLEDDESC: string | null;
  DR: number;
  CR: number;
};

export type TreeNode = {
  id: string;
  code: string;
  name: string;
  type: "maingroup" | "group" | "subgroup" | "account" | "sledger";
  dr: number;
  cr: number;
  children?: TreeNode[];
};

export type LedgerTreeResponse = {
  success: boolean;
  totalRawRows: number;
  totalRoots: number;
  data: TreeNode[];
};
