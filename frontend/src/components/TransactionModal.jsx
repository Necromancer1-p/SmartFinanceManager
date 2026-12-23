import { useEffect, useState } from 'react';
import { Modal, Button } from 'react-bootstrap';
import axios from 'axios';
import config from '../config';
import { useToast } from '../utils/toastContext';

const EMPTY_FORM = {
  amount: '',
  category: '',
  type: 'Expense',
  date: new Date().toISOString().split('T')[0],
};

function TransactionModal({ show, onHide, transaction, onSaved }) {
  const isEdit = Boolean(transaction);
  const { showToast } = useToast();
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!show) return;
    setError('');
    if (transaction) {
      setFormData({
        amount: transaction.amount,
        category: transaction.category,
        type: transaction.type,
        date: transaction.date,
      });
    } else {
      setFormData({
        ...EMPTY_FORM,
        date: new Date().toISOString().split('T')[0],
      });
    }
  }, [show, transaction]);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const payload = {
        ...formData,
        category: formData.category.replace(/[^\w\s&/.-]/g, '').trim(),
      };

      if (isEdit) {
        await axios.post(`${config.API_URL}/edit/${transaction.id}`, payload, { withCredentials: true });
        showToast('Transaction updated!', 'success');
      } else {
        await axios.post(`${config.API_URL}/add`, payload, { withCredentials: true });
        showToast('Transaction added!', 'success');
      }
      onSaved();
      onHide();
    } catch (err) {
      console.error('[TransactionModal] Failed to save transaction:', err);
      const errors = err.response?.data?.errors;
      const firstError = errors ? Object.values(errors).flat()[0] : null;
      setError(firstError || err.response?.data?.message || 'Error saving transaction.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal show={show} onHide={onHide} centered>
      <Modal.Header closeButton>
        <Modal.Title className="fw-bold">
          {isEdit ? 'Edit Transaction' : 'Add Transaction'}
        </Modal.Title>
      </Modal.Header>
      <form onSubmit={handleSubmit}>
        <Modal.Body>
          {error && <div className="alert alert-danger small py-2">{error}</div>}

          <div className="mb-3">
            <div className="btn-group w-100" role="group">
              <input
                type="radio"
                className="btn-check"
                name="type"
                id="modal-expense"
                value="Expense"
                checked={formData.type === 'Expense'}
                onChange={handleChange}
              />
              <label className="btn btn-outline-danger" htmlFor="modal-expense">Expense</label>

              <input
                type="radio"
                className="btn-check"
                name="type"
                id="modal-income"
                value="Income"
                checked={formData.type === 'Income'}
                onChange={handleChange}
              />
              <label className="btn btn-outline-success" htmlFor="modal-income">Income</label>
            </div>
          </div>

          <div className="mb-3">
            <label className="form-label small fw-bold opacity-75">DATE</label>
            <input
              type="date"
              name="date"
              className="form-control"
              value={formData.date}
              onChange={handleChange}
              required
            />
          </div>

          <div className="mb-3">
            <label className="form-label small fw-bold opacity-75">CATEGORY</label>
            <input
              type="text"
              name="category"
              list="modalCategoryOptions"
              className="form-control"
              placeholder="e.g. Food, Travel"
              value={formData.category}
              onChange={handleChange}
              required
            />
            <datalist id="modalCategoryOptions">
              <option value="Food" />
              <option value="Travel" />
              <option value="Groceries" />
              <option value="Rent" />
              <option value="Salary" />
              <option value="UPI Transfer" />
              <option value="Entertainment" />
            </datalist>
          </div>

          <div className="mb-2">
            <label className="form-label small fw-bold opacity-75">AMOUNT (₹)</label>
            <div className="input-group">
              <span className="input-group-text">₹</span>
              <input
                type="number"
                step="0.01"
                name="amount"
                className="form-control"
                placeholder="0.00"
                value={formData.amount}
                onChange={handleChange}
                required
              />
            </div>
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="light" onClick={onHide} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={submitting}>
            {submitting ? 'Saving...' : isEdit ? 'Update Transaction' : 'Save Transaction'}
          </Button>
        </Modal.Footer>
      </form>
    </Modal>
  );
}

export default TransactionModal;
