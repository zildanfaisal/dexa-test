import type { ReactNode } from 'react'
import type { Pagination } from '../types'

export interface TableColumn<T> {
  key: string
  title: string
  render: (row: T) => ReactNode
  className?: string
}

interface DataTableProps<T> {
  rows: T[]
  columns: TableColumn<T>[]
  getRowKey: (row: T) => string | number
  pagination?: Pagination
  onPageChange?: (page: number) => void
  emptyMessage?: string
}

export function DataTable<T>({
  rows,
  columns,
  getRowKey,
  pagination,
  onPageChange,
  emptyMessage = 'Belum ada data.',
}: DataTableProps<T>) {
  return (
    <>
      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              {columns.map((column) => (
                <th className={column.className} key={column.key} scope="col">
                  {column.title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={getRowKey(row)}>
                {columns.map((column) => (
                  <td className={column.className} key={column.key}>
                    {column.render(row)}
                  </td>
                ))}
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td className="empty-cell" colSpan={columns.length}>
                  {emptyMessage}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {pagination && onPageChange && (
        <div className="pagination">
          <span>
            Halaman {pagination.page} dari {Math.max(pagination.totalPages, 1)} ·{' '}
            {pagination.total} data
          </span>
          <div className="pagination-actions">
            <button
              className="button button-secondary button-small"
              disabled={pagination.page <= 1}
              onClick={() => onPageChange(pagination.page - 1)}
              type="button"
            >
              Sebelumnya
            </button>
            <button
              className="button button-secondary button-small"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => onPageChange(pagination.page + 1)}
              type="button"
            >
              Berikutnya
            </button>
          </div>
        </div>
      )}
    </>
  )
}
