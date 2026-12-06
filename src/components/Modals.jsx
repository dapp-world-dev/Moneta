import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, ArrowLeftRight, X } from 'lucide-react';
import { CurrencyInput } from './CurrencyInput';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  THEMES,
  formatMoney,
  formatThousands,
  parseThousands,
  todayIso,
} from '../utils';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function pickDefaultAccountId(accounts, excludeId = null) {
  const candidates = excludeId == null
    ? accounts
    : accounts.filter((acc) => String(acc.id) !== String(excludeId));
  if (candidates.length === 0) return accounts[0]?.id ? String(accounts[0].id) : '';
  const sorted = [...candidates].sort((a, b) => b.balance - a.balance);
  return String(sorted[0].id);
}

function useModalA11y(modalRef, onClose, disabled = false) {
  const [previousFocus] = useState(() => (typeof document !== 'undefined' ? document.activeElement : null));

  useEffect(() => () => {
    if (previousFocus && typeof previousFocus.focus === 'function' && document.contains(previousFocus)) {
      requestAnimationFrame(() => previousFocus.focus());
    }
  }, [previousFocus]);

  useEffect(() => {
    function handleKey(event) {
      if (event.key === 'Escape' && !disabled) {
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !modalRef.current) return;
      const focusables = Array.from(modalRef.current.querySelectorAll(FOCUSABLE_SELECTOR));
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey) {
        if (document.activeElement === first || !modalRef.current.contains(document.activeElement)) {
          event.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last || !modalRef.current.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [modalRef, onClose, disabled]);
}

export function TransactionModal({ onClose, onSubmit, accounts, initial = null, saving = false }) {
  const modalRef = useRef(null);
  useModalA11y(modalRef, onClose, saving);
  const isEdit = Boolean(initial);
  const defaultType = initial?.type || 'expense';
  const [form, setForm] = useState({
    title: initial?.title || '',
    amount: initial?.amount ? formatThousands(initial.amount) : '',
    type: defaultType,
    category: initial?.category || (defaultType === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]),
    account_id: initial?.account_id || accounts[0]?.id || 1,
    date: initial?.date || todayIso(),
    note: initial?.note || '',
  });
  const [error, setError] = useState('');

  const categories = form.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const categoryOptions = categories.includes(form.category)
    ? categories
    : [form.category, ...categories];

  function selectType(nextType) {
    const nextCategories = nextType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    setForm((prev) => ({
      ...prev,
      type: nextType,
      category: nextCategories.includes(prev.category) ? prev.category : nextCategories[0],
    }));
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    const amountNum = parseThousands(form.amount);
    if (!Number.isSafeInteger(amountNum) || amountNum <= 0) {
      setError('Nominal harus berupa angka bulat lebih dari 0.');
      return;
    }
    const ok = await onSubmit({
      ...form,
      amount: amountNum,
      account_id: Number(form.account_id),
    });
    if (ok) onClose();
  }

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && !saving && onClose()}>
      <form ref={modalRef} className="modal" onSubmit={handleSubmit} role="dialog" aria-modal="true" aria-labelledby="tx-modal-title">
        <div className="modal-head">
          <div>
            <span className="modal-kicker">{isEdit ? 'Ubah transaksi' : 'Catat arus kas'}</span>
            <h2 id="tx-modal-title">{isEdit ? 'Edit transaksi' : 'Transaksi baru'}</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Tutup dialog">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="segmented-control modal-segment" role="group" aria-label="Tipe transaksi">
          <button
            type="button"
            aria-pressed={form.type === 'expense'}
            className={form.type === 'expense' ? 'active' : ''}
            onClick={() => selectType('expense')}
          >
            Pengeluaran
          </button>
          <button
            type="button"
            aria-pressed={form.type === 'income'}
            className={form.type === 'income' ? 'active' : ''}
            onClick={() => selectType('income')}
          >
            Pemasukan
          </button>
        </div>

        {error && <div className="form-error" role="alert">{error}</div>}

        <label>
          Judul transaksi
          <input
            required
            name="title"
            value={form.title}
            onChange={handleChange}
            placeholder={form.type === 'income' ? 'Nama sumber pemasukan' : 'Nama transaksi atau merchant'}
            autoFocus
          />
        </label>

        <div className="form-grid">
          <label>
            Nominal (IDR)
            <CurrencyInput
              required
              name="amount"
              value={form.amount}
              onChange={(val) => setForm((prev) => ({ ...prev, amount: val }))}
              placeholder="0"
            />
          </label>
          <label>
            Kategori
            <select name="category" value={form.category} onChange={handleChange}>
              {categoryOptions.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="form-grid">
          <label>
            Akun
            <select name="account_id" value={form.account_id} onChange={handleChange}>
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name} ({formatMoney(acc.balance, true)})
                </option>
              ))}
            </select>
          </label>
          <label>
            Tanggal
            <input required type="date" name="date" value={form.date} onChange={handleChange} />
          </label>
        </div>

        <label>
          Catatan <span className="optional">(opsional)</span>
          <textarea
            name="note"
            value={form.note}
            onChange={handleChange}
            rows="2"
            placeholder="Tambahkan keterangan singkat jika perlu"
          />
        </label>

        <div className="modal-actions">
          <button type="button" className="secondary-button" onClick={onClose} disabled={saving}>Batal</button>
          <button type="submit" className="primary-button" disabled={saving}>
            {saving ? 'Menyimpan...' : isEdit ? 'Simpan perubahan' : 'Simpan transaksi'}
          </button>
        </div>
      </form>
    </div>
  );
}

export function BudgetModal({ onClose, onSubmit, existingCategories = [], initial = null, saving = false }) {
  const modalRef = useRef(null);
  useModalA11y(modalRef, onClose, saving);
  const isEdit = Boolean(initial);
  const availableCategories = EXPENSE_CATEGORIES.filter((c) => !existingCategories.includes(c));
  const [category, setCategory] = useState(initial?.category || availableCategories[0] || 'Lainnya');
  const [amount, setAmount] = useState(initial?.amount ? formatThousands(initial.amount) : '');
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    const amountNum = parseThousands(amount);
    if (!Number.isSafeInteger(amountNum) || amountNum <= 0) {
      setError('Batas anggaran harus lebih dari 0.');
      return;
    }
    const ok = await onSubmit(isEdit ? { amount: amountNum } : { category: category.trim(), amount: amountNum });
    if (ok) onClose();
  }

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && !saving && onClose()}>
      <form ref={modalRef} className="modal" onSubmit={handleSubmit} role="dialog" aria-modal="true" aria-labelledby="budget-modal-title">
        <div className="modal-head">
          <div>
            <span className="modal-kicker">Anggaran periode</span>
            <h2 id="budget-modal-title">{isEdit ? `Ubah batas ${initial.category}` : 'Tambah anggaran'}</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Tutup dialog">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        {error && <div className="form-error" role="alert">{error}</div>}
        {!isEdit && (
          <label>
            Kategori pengeluaran
            {availableCategories.length > 0 ? (
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                {availableCategories.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            ) : (
              <input
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Nama kategori"
              />
            )}
          </label>
        )}
        <label>
          Batas anggaran (IDR)
          <CurrencyInput
            required
            value={amount}
            onChange={setAmount}
            placeholder="0"
            autoFocus
          />
        </label>
        <div className="modal-actions">
          <button type="button" className="secondary-button" onClick={onClose} disabled={saving}>Batal</button>
          <button type="submit" className="primary-button" disabled={saving}>
            {saving ? 'Menyimpan...' : 'Simpan anggaran'}
          </button>
        </div>
      </form>
    </div>
  );
}

export function GoalModal({ onClose, onSubmit, accounts = [], saving = false }) {
  const modalRef = useRef(null);
  useModalA11y(modalRef, onClose, saving);
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [saved, setSaved] = useState('0');
  const [accountId, setAccountId] = useState(() => pickDefaultAccountId(accounts));
  const [date, setDate] = useState(todayIso);
  const [error, setError] = useState('');

  const parsedSaved = saved.trim() === '' ? 0 : parseThousands(saved);
  const hasInitialDeposit = Number.isSafeInteger(parsedSaved) && parsedSaved > 0;
  const selectedAccount = accounts.find((acc) => String(acc.id) === String(accountId)) || null;
  const insufficientBalance = hasInitialDeposit && (!selectedAccount || parsedSaved > selectedAccount.balance);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    const targetNum = parseThousands(target);
    const savedNum = saved.trim() === '' ? 0 : parseThousands(saved);
    if (!Number.isSafeInteger(targetNum) || targetNum <= 0) {
      setError('Target dana harus lebih dari 0.');
      return;
    }
    if (!Number.isSafeInteger(savedNum) || savedNum < 0) {
      setError('Dana awal tidak boleh negatif.');
      return;
    }
    if (savedNum > 0) {
      if (!selectedAccount) {
        setError('Pilih akun sumber dana untuk dana awal target.');
        return;
      }
      if (savedNum > selectedAccount.balance) {
        setError(`Saldo akun ${selectedAccount.name} tidak mencukupi (${formatMoney(selectedAccount.balance)}).`);
        return;
      }
    }
    const payload = savedNum > 0
      ? { name: name.trim(), target: targetNum, saved: savedNum, account_id: Number(accountId), date }
      : { name: name.trim(), target: targetNum, saved: 0 };
    const ok = await onSubmit(payload);
    if (ok) onClose();
  }

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && !saving && onClose()}>
      <form ref={modalRef} className="modal" onSubmit={handleSubmit} role="dialog" aria-modal="true" aria-labelledby="goal-modal-title">
        <div className="modal-head">
          <div>
            <span className="modal-kicker">Kantong tabungan</span>
            <h2 id="goal-modal-title">Buat target baru</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Tutup dialog">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        {error && <div className="form-error" role="alert">{error}</div>}
        <label>
          Nama target
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nama tujuan tabungan"
            autoFocus
          />
        </label>
        <div className="form-grid">
          <label>
            Target dana (IDR)
            <CurrencyInput
              required
              value={target}
              onChange={setTarget}
              placeholder="0"
            />
          </label>
          <label>
            Dana terkumpul awal
            <CurrencyInput
              value={saved}
              onChange={setSaved}
              placeholder="0"
            />
          </label>
        </div>
        {hasInitialDeposit && (
          <>
            <div className="form-grid">
              <label>
                Akun sumber dana awal
                <select value={accountId} onChange={(e) => setAccountId(e.target.value)}>
                  {accounts.length === 0 && <option value="">Belum ada akun</option>}
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name} ({formatMoney(acc.balance, true)})
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Tanggal alokasi
                <input required type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              </label>
            </div>
            {selectedAccount && (
              <div className={`transfer-preview ${insufficientBalance ? 'is-invalid' : ''}`}>
                <span>Saldo {selectedAccount.name} setelah alokasi (dicatat ke kategori Menabung)</span>
                <strong className={insufficientBalance ? 'tone-danger' : ''}>
                  {formatMoney(selectedAccount.balance - parsedSaved)}
                </strong>
              </div>
            )}
          </>
        )}
        <div className="modal-actions">
          <button type="button" className="secondary-button" onClick={onClose} disabled={saving}>Batal</button>
          <button type="submit" className="primary-button" disabled={saving || insufficientBalance}>
            {saving ? 'Menyimpan...' : 'Buat target'}
          </button>
        </div>
      </form>
    </div>
  );
}

export function GoalContributeModal({ goal, accounts = [], onClose, onSubmit, saving = false }) {
  const modalRef = useRef(null);
  useModalA11y(modalRef, onClose, saving);
  const [amount, setAmount] = useState('');
  const [accountId, setAccountId] = useState(() => pickDefaultAccountId(accounts));
  const [date, setDate] = useState(todayIso);
  const [error, setError] = useState('');

  const remaining = Math.max(0, goal.target - goal.saved);
  const selectedAccount = accounts.find((acc) => String(acc.id) === String(accountId)) || null;
  const basePresets = [250000, 500000, 1000000];
  const presetItems = basePresets.map((val) => ({ val, label: `+${formatMoney(val, true)}` }));
  if (remaining > 0) {
    presetItems.push({ val: remaining, label: `Lunasi (${formatMoney(remaining, true)})` });
  }

  const parsedAmount = parseThousands(amount);
  const hasValidPositive = Number.isSafeInteger(parsedAmount) && parsedAmount > 0;
  const exceedsBalance = selectedAccount ? (hasValidPositive && parsedAmount > selectedAccount.balance) : true;

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    const amountNum = parseThousands(amount);
    if (!selectedAccount) {
      setError('Belum ada akun keuangan yang dapat digunakan sebagai sumber dana.');
      return;
    }
    if (!Number.isSafeInteger(amountNum) || amountNum <= 0) {
      setError('Nominal setoran harus lebih dari 0.');
      return;
    }
    if (amountNum > selectedAccount.balance) {
      setError(`Saldo akun ${selectedAccount.name} tidak mencukupi (${formatMoney(selectedAccount.balance)}).`);
      return;
    }
    const ok = await onSubmit({ amount: amountNum, account_id: Number(accountId), date });
    if (ok) onClose();
  }

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && !saving && onClose()}>
      <form ref={modalRef} className="modal" onSubmit={handleSubmit} role="dialog" aria-modal="true" aria-labelledby="fund-modal-title">
        <div className="modal-head">
          <div>
            <span className="modal-kicker">Tambah dana target</span>
            <h2 id="fund-modal-title">{goal.name}</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Tutup dialog">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="goal-modal-summary">
          <div>
            <span>Terkumpul</span>
            <strong>{formatMoney(goal.saved)}</strong>
          </div>
          <div>
            <span>Sisa target</span>
            <strong>{formatMoney(remaining)}</strong>
          </div>
        </div>
        {accounts.length === 0 && (
          <div className="form-error" role="alert">
            Tambah akun keuangan terlebih dahulu untuk mengalokasikan dana tabungan.
          </div>
        )}
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="form-grid">
          <label>
            Akun sumber dana
            <select value={accountId} onChange={(e) => setAccountId(e.target.value)} disabled={accounts.length === 0}>
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name} ({formatMoney(acc.balance, true)})
                </option>
              ))}
            </select>
          </label>
          <label>
            Tanggal alokasi
            <input required type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
        </div>
        <label>
          Nominal tambahan (IDR)
          <CurrencyInput
            required
            value={amount}
            onChange={setAmount}
            placeholder="0"
            autoFocus
            disabled={accounts.length === 0}
          />
        </label>
        <div className="chip-row">
          {presetItems.map((item, idx) => (
            <button
              key={`${item.val}-${idx}`}
              type="button"
              className="quick-chip"
              disabled={!selectedAccount || item.val > selectedAccount.balance}
              onClick={() => setAmount(formatThousands(item.val))}
            >
              {item.label}
            </button>
          ))}
        </div>
        {selectedAccount && (
          <div className={`transfer-preview ${exceedsBalance ? 'is-invalid' : ''}`}>
            <span>
              {hasValidPositive
                ? `Sisa saldo ${selectedAccount.name} setelah menabung`
                : `Saldo tersedia di ${selectedAccount.name}`}
            </span>
            <strong className={exceedsBalance ? 'tone-danger' : ''}>
              {formatMoney(hasValidPositive ? selectedAccount.balance - parsedAmount : selectedAccount.balance)}
            </strong>
          </div>
        )}
        <div className="modal-actions">
          <button type="button" className="secondary-button" onClick={onClose} disabled={saving}>Batal</button>
          <button type="submit" className="primary-button" disabled={saving || accounts.length === 0 || exceedsBalance}>
            {saving ? 'Menyimpan...' : 'Tambah dana'}
          </button>
        </div>
      </form>
    </div>
  );
}

export function AccountModal({ onClose, onSubmit, saving = false }) {
  const modalRef = useRef(null);
  useModalA11y(modalRef, onClose, saving);
  const [name, setName] = useState('');
  const [type, setType] = useState('bank');
  const [openingBalance, setOpeningBalance] = useState('0');
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    const balanceNum = openingBalance.trim() === '' ? 0 : parseThousands(openingBalance, { allowNegative: true });
    if (!Number.isSafeInteger(balanceNum)) {
      setError('Saldo awal harus berupa angka bulat.');
      return;
    }
    const ok = await onSubmit({ name: name.trim(), type, opening_balance: balanceNum });
    if (ok) onClose();
  }

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && !saving && onClose()}>
      <form ref={modalRef} className="modal" onSubmit={handleSubmit} role="dialog" aria-modal="true" aria-labelledby="acc-modal-title">
        <div className="modal-head">
          <div>
            <span className="modal-kicker">Dompet dan rekening</span>
            <h2 id="acc-modal-title">Tambah akun baru</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Tutup dialog">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        {error && <div className="form-error" role="alert">{error}</div>}
        <label>
          Nama akun
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nama rekening atau dompet"
            autoFocus
          />
        </label>
        <div className="form-grid">
          <label>
            Jenis akun
            <select value={type} onChange={(e) => setType(e.target.value)}>
              <option value="bank">Rekening Bank</option>
              <option value="e-wallet">E-Wallet</option>
              <option value="cash">Tunai</option>
            </select>
          </label>
          <label>
            Saldo awal (IDR)
            <CurrencyInput
              allowNegative
              value={openingBalance}
              onChange={setOpeningBalance}
              placeholder="0"
            />
          </label>
        </div>
        <div className="modal-actions">
          <button type="button" className="secondary-button" onClick={onClose} disabled={saving}>Batal</button>
          <button type="submit" className="primary-button" disabled={saving}>
            {saving ? 'Menyimpan...' : 'Simpan akun'}
          </button>
        </div>
      </form>
    </div>
  );
}

export function TransferModal({ accounts = [], initialFromId = null, onClose, onSubmit, saving = false }) {
  const modalRef = useRef(null);
  useModalA11y(modalRef, onClose, saving);
  const [fromId, setFromId] = useState(() => (
    initialFromId && accounts.some((a) => String(a.id) === String(initialFromId))
      ? String(initialFromId)
      : pickDefaultAccountId(accounts)
  ));
  const [toId, setToId] = useState(() => pickDefaultAccountId(accounts, initialFromId || pickDefaultAccountId(accounts)));
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayIso);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const fromAcc = accounts.find((a) => String(a.id) === String(fromId)) || null;
  const toAcc = accounts.find((a) => String(a.id) === String(toId)) || null;
  const parsedAmount = parseThousands(amount);
  const hasValidPositive = Number.isSafeInteger(parsedAmount) && parsedAmount > 0;
  const sameAccount = Boolean(fromAcc && toAcc && fromAcc.id === toAcc.id);
  const insufficient = Boolean(fromAcc && hasValidPositive && parsedAmount > fromAcc.balance);

  function handleFromChange(nextFrom) {
    if (nextFrom === toId) setToId(fromId);
    setFromId(nextFrom);
  }

  function handleToChange(nextTo) {
    if (nextTo === fromId) setFromId(toId);
    setToId(nextTo);
  }

  function handleSwap() {
    setFromId(toId);
    setToId(fromId);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (accounts.length < 2 || !fromAcc || !toAcc) {
      setError('Minimal diperlukan 2 akun untuk melakukan transfer.');
      return;
    }
    if (fromAcc.id === toAcc.id) {
      setError('Akun asal dan akun tujuan harus berbeda.');
      return;
    }
    const amountNum = parseThousands(amount);
    if (!Number.isSafeInteger(amountNum) || amountNum <= 0) {
      setError('Nominal transfer harus lebih dari 0.');
      return;
    }
    if (amountNum > fromAcc.balance) {
      setError(`Saldo akun ${fromAcc.name} tidak mencukupi (${formatMoney(fromAcc.balance)}).`);
      return;
    }
    const ok = await onSubmit({
      from_account_id: Number(fromId),
      to_account_id: Number(toId),
      amount: amountNum,
      date,
      note: note.trim(),
    });
    if (ok) onClose();
  }

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && !saving && onClose()}>
      <form ref={modalRef} className="modal" onSubmit={handleSubmit} role="dialog" aria-modal="true" aria-labelledby="transfer-modal-title">
        <div className="modal-head">
          <div>
            <span className="modal-kicker">Pemindahan dana internal</span>
            <h2 id="transfer-modal-title">Transfer antar akun</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Tutup dialog">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {accounts.length < 2 && (
          <div className="form-error" role="alert">
            Tambah minimal 1 akun lagi agar kamu bisa memindahkan saldo antar dompet atau rekening.
          </div>
        )}
        {error && <div className="form-error" role="alert">{error}</div>}

        <div className="transfer-route">
          <label>
            Akun asal
            <select value={fromId} onChange={(e) => handleFromChange(e.target.value)} disabled={accounts.length < 2}>
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name} ({formatMoney(acc.balance, true)})
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="icon-button transfer-swap-btn"
            onClick={handleSwap}
            disabled={accounts.length < 2}
            aria-label="Tukar akun asal dan tujuan"
            title="Tukar arah transfer"
          >
            <ArrowLeftRight size={17} aria-hidden="true" />
          </button>
          <label>
            Akun tujuan
            <select value={toId} onChange={(e) => handleToChange(e.target.value)} disabled={accounts.length < 2}>
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name} ({formatMoney(acc.balance, true)})
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="form-grid">
          <label>
            Nominal transfer (IDR)
            <CurrencyInput
              required
              value={amount}
              onChange={setAmount}
              placeholder="0"
              autoFocus
              disabled={accounts.length < 2}
            />
          </label>
          <label>
            Tanggal
            <input required type="date" value={date} onChange={(e) => setDate(e.target.value)} disabled={accounts.length < 2} />
          </label>
        </div>

        <label>
          Catatan <span className="optional">(opsional)</span>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Tambahkan keterangan singkat jika perlu"
            disabled={accounts.length < 2}
          />
        </label>

        {fromAcc && toAcc && (
          <div className={`transfer-preview-grid ${insufficient || sameAccount ? 'is-invalid' : ''}`}>
            <div>
              <span>{fromAcc.name} setelah transfer</span>
              <strong className={insufficient ? 'tone-danger' : ''}>
                {formatMoney(hasValidPositive ? fromAcc.balance - parsedAmount : fromAcc.balance)}
              </strong>
            </div>
            <div>
              <span>{toAcc.name} setelah transfer</span>
              <strong className="tone-green">
                {formatMoney(hasValidPositive ? toAcc.balance + parsedAmount : toAcc.balance)}
              </strong>
            </div>
          </div>
        )}

        <div className="modal-actions">
          <button type="button" className="secondary-button" onClick={onClose} disabled={saving}>Batal</button>
          <button
            type="submit"
            className="primary-button"
            disabled={saving || accounts.length < 2 || sameAccount || insufficient}
          >
            {saving ? 'Memproses...' : 'Kirim transfer'}
          </button>
        </div>
      </form>
    </div>
  );
}

export function ProfileModal({ profile, theme, onSelectTheme, onClose, onSubmit, saving = false }) {
  const modalRef = useRef(null);
  useModalA11y(modalRef, onClose, saving);
  const [name, setName] = useState(profile?.name || '');
  const [savingsTarget, setSavingsTarget] = useState(String(profile?.savingsTarget || 20));
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    const targetNum = Math.round(Number(savingsTarget));
    if (!name.trim()) {
      setError('Nama tampilan tidak boleh kosong.');
      return;
    }
    if (!Number.isInteger(targetNum) || targetNum < 1 || targetNum > 95) {
      setError('Target rasio tabungan harus antara 1% hingga 95%.');
      return;
    }
    const ok = await onSubmit({ name: name.trim(), savingsTarget: targetNum });
    if (ok) onClose();
  }

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && !saving && onClose()}>
      <form ref={modalRef} className="modal" onSubmit={handleSubmit} role="dialog" aria-modal="true" aria-labelledby="profile-modal-title">
        <div className="modal-head">
          <div>
            <span className="modal-kicker">Pengaturan</span>
            <h2 id="profile-modal-title">Profil &amp; Tampilan</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Tutup dialog">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        {error && <div className="form-error" role="alert">{error}</div>}
        <label>
          Nama tampilan
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nama tampilan"
          />
        </label>
        <label>
          Target rasio tabungan bulanan (%)
          <input
            required
            min="1"
            max="95"
            step="1"
            type="number"
            value={savingsTarget}
            onChange={(e) => setSavingsTarget(e.target.value)}
            placeholder="20"
          />
        </label>
        <div className="theme-section">
          <span className="theme-section-label">Tema tampilan</span>
          <div className="theme-grid">
            {THEMES.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`theme-option ${theme === item.id ? 'active' : ''}`}
                aria-pressed={theme === item.id}
                onClick={() => onSelectTheme(item.id)}
              >
                <span className="theme-swatches" aria-hidden="true">
                  {item.swatches.map((hex, i) => (
                    <i key={i} style={{ background: hex }} />
                  ))}
                </span>
                <div>
                  <strong>{item.name}</strong>
                  <span>{item.desc}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
        <div className="modal-actions">
          <button type="button" className="secondary-button" onClick={onClose} disabled={saving}>Batal</button>
          <button type="submit" className="primary-button" disabled={saving}>
            {saving ? 'Menyimpan...' : 'Simpan pengaturan'}
          </button>
        </div>
      </form>
    </div>
  );
}

export function ConfirmModal({
  title,
  message,
  detail,
  confirmLabel = 'Ya, hapus',
  onClose,
  onConfirm,
  busy = false,
}) {
  const modalRef = useRef(null);
  useModalA11y(modalRef, onClose, busy);

  useEffect(() => {
    modalRef.current?.querySelector('button.secondary-button')?.focus();
  }, []);

  async function handleConfirm() {
    const ok = await onConfirm();
    if (ok) onClose();
  }

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <div ref={modalRef} className="modal confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title">
        <div className="confirm-head">
          <span className="confirm-icon" aria-hidden="true">
            <AlertTriangle size={20} />
          </span>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            disabled={busy}
            aria-label="Tutup dialog"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <h2 id="confirm-title">{title}</h2>
        <p className="confirm-message">{message}</p>
        {detail && <div className="confirm-detail">{detail}</div>}
        <div className="modal-actions">
          <button type="button" className="secondary-button" onClick={onClose} disabled={busy}>
            Batal
          </button>
          <button type="button" className="danger-button" onClick={handleConfirm} disabled={busy}>
            {busy ? 'Menghapus...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
