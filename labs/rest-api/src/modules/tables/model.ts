export type TableSummaryItem = {
  tableName: string;
  numRows?: number | null;
  lastAnalyzed?: string | null;
};

export type TablesResponse = {
  success: boolean;
  count: number;
  search?: string;
  tables: (string | TableSummaryItem)[];
};

export type ColumnDetail = {
  columnName: string;
  dataType: string;
  dataLength: number;
  dataPrecision: number | null;
  dataScale: number | null;
  nullable: boolean;
  columnId: number;
};

export type ConstraintDetail = {
  constraintName: string;
  constraintType: string;
  columnName: string;
  refTable?: string | null;
  refColumn?: string | null;
};

export type TableDetailsResponse = {
  success: boolean;
  tableName: string;
  columns: ColumnDetail[];
  constraints: ConstraintDetail[];
};

export type TableDataResponse = {
  success: boolean;
  tableName: string;
  count: number;
  limit: number;
  offset: number;
  data: Record<string, unknown>[];
};

export type DatabaseSummaryResponse = {
  success: boolean;
  totalTables: number;
  topTablesByRows: {
    tableName: string;
    numRows: number;
  }[];
};
