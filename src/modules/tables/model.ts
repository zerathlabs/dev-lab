export interface TableSummaryItem {
  tableName: string;
  numRows?: number | null;
  lastAnalyzed?: string | null;
}

export interface TablesResponse {
  success: boolean;
  count: number;
  search?: string;
  tables: (string | TableSummaryItem)[];
}

export interface ColumnDetail {
  columnName: string;
  dataType: string;
  dataLength: number;
  dataPrecision: number | null;
  dataScale: number | null;
  nullable: boolean;
  columnId: number;
}

export interface ConstraintDetail {
  constraintName: string;
  constraintType: string;
  columnName: string;
  refTable?: string | null;
  refColumn?: string | null;
}

export interface TableDetailsResponse {
  success: boolean;
  tableName: string;
  columns: ColumnDetail[];
  constraints: ConstraintDetail[];
}

export interface TableDataResponse {
  success: boolean;
  tableName: string;
  count: number;
  limit: number;
  offset: number;
  data: Record<string, unknown>[];
}

export interface DatabaseSummaryResponse {
  success: boolean;
  totalTables: number;
  topTablesByRows: {
    tableName: string;
    numRows: number;
  }[];
}

