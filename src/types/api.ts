export interface ApiResponse<T> {
  statusCode: number;
  content: T;
  message?: string;
  dateTime?: string;
}

export interface PaginatedContent<T> {
  pageIndex: number;
  pageSize: number;
  totalRow: number;
  keywords: string | null;
  data: T[];
}

export interface PaginationParams {
  pageIndex?: number;
  pageSize?: number;
  keyword?: string;
}

