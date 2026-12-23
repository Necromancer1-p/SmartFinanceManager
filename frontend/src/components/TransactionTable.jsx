import { Link } from 'react-router-dom';
import { Pencil, Trash2 } from 'lucide-react';
import { formatINR } from '../utils/formatters';

function TransactionTable({ data, chartTextColor, onEdit, handleDelete, page, setPage }) {
  return (
    <>
      <div className="table-responsive">
          <table className="table table-hover mt-2 align-middle" style={{ color: chartTextColor }}>
          <thead className="table-light">
              <tr>
              <th>Date</th>
              <th>Category</th>
              <th>Type</th>
              <th>Amount</th>
              <th>Action</th>
              </tr>
          </thead>
          <tbody>
              {data.transactions.map((t) => (
              <tr key={t.id}>
                  <td className="tabular-nums">{t.date}</td>
                  <td className="fw-medium">{t.category}</td>
                  <td>
                    <span className={`badge rounded-pill ${t.type === 'Income' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'}`}>{t.type}</span>
                  </td>
                  <td className="fw-bold tabular-nums">{formatINR(t.amount)}</td>
                  <td>
                  {onEdit ? (
                    <button onClick={() => onEdit(t)} className="btn btn-sm btn-outline-warning me-2 d-inline-flex align-items-center" aria-label="Edit transaction">
                      <Pencil size={15} />
                    </button>
                  ) : (
                    <Link to={`/edit/${t.id}`} className="btn btn-sm btn-outline-warning me-2 d-inline-flex align-items-center" aria-label="Edit transaction">
                      <Pencil size={15} />
                    </Link>
                  )}
                  <button onClick={() => handleDelete(t.id)} className="btn btn-sm btn-outline-danger d-inline-flex align-items-center" aria-label="Delete transaction">
                    <Trash2 size={15} />
                  </button>
                  </td>
              </tr>
              ))}
              {data.transactions.length === 0 && (
              <tr><td colSpan="5" className="text-center p-3 opacity-50">No transactions found.</td></tr>
              )}
          </tbody>
          </table>
      </div>

      {/* Pagination is handled here by the worker! */}
      <div className="d-flex justify-content-center gap-2 mt-3">
        <button className="btn btn-sm btn-outline-primary" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
        <span className="align-self-center small">Page {data.pagination.current_page} of {data.pagination.total_pages}</span>
        <button className="btn btn-sm btn-outline-primary" disabled={page >= data.pagination.total_pages} onClick={() => setPage(page + 1)}>Next</button>
      </div>
    </>
  );
}

export default TransactionTable;