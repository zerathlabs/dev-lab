export type ActLedgerTable = {
  comp_code: string;
  div_code: string;
  yearcode: number;
  docno: string;
  docdate: Date;
  accountcode: string;
  sledcode?: string | null;
  narration?: string | null;
  dr?: number | null;
  cr?: number | null;
  intdocno: number;
  status: number;
  opbal?: string | null;
};

export type AcmAccountTable = {
  comp_code: string;
  div_code: string;
  accountcode: string;
  accountdesc: string;
  group1code: string;
  group2code: string;
  group3code: string;
};

export type AcmSledgerTable = {
  comp_code: string;
  div_code: string;
  accountcode: string;
  sledcode: string;
  sleddesc: string;
};

export type AcmGroup1Table = {
  comp_code: string;
  div_code: string;
  group1code: string;
  group1desc: string;
};

export type AcmGroup2Table = {
  comp_code: string;
  div_code: string;
  group2code: string;
  group2desc: string;
};

export type AcmGroup3Table = {
  comp_code: string;
  div_code: string;
  group3code: string;
  group3desc: string;
};

export type OracleDatabase = {
  ACTLEDGER: ActLedgerTable;
  acmaccount: AcmAccountTable;
  ACMSLEDGER: AcmSledgerTable;
  acmgroup1: AcmGroup1Table;
  acmgroup2: AcmGroup2Table;
  acmgroup3: AcmGroup3Table;
  [key: string]: any;
};
