# Glossary

BKT Bank is a fictional online bank: a customer sees their accounts, their transactions and their cards. Code uses the English term; the UI shows the Spanish one in brackets.

**Account** (Cuenta):
A place where the customer's money is held, identified by its IBAN, with a type (Corriente, Ahorro) and a currency (`accounts` table).
_Avoid_: wallet, deposit

**Balance** (Saldo):
An account's opening balance plus the sum of its transactions, in cents. It is computed, never stored.
_Avoid_: total, funds

**Global position** (Posición global):
All of the customer's accounts and their combined balance, shown on the home page.
_Avoid_: dashboard, overview

**Transaction** (Movimiento):
A single debit or credit on an account, with a booking date, a description, a category and a signed amount in cents (`transactions` table).
_Avoid_: movement, operation, payment

**Debit** (Cargo) / **Credit** (Abono):
A transaction with a negative amount (money out) / a positive amount (money in).
_Avoid_: expense / income as a sign of the amount

**Internal transfer** (Traspaso):
A transaction that only moves money between the customer's own accounts, such as those in the Ahorro category. It counts neither as income nor as spending (`INTERNAL_TRANSFER_CATEGORIES` in `src/lib/insights.ts`).
_Avoid_: savings movement, internal payment

**Category** (Categoría):
The spending group a transaction belongs to, such as Vivienda or Supermercado (`categories` table).
_Avoid_: tag, type

**Card** (Tarjeta):
A debit or credit card linked to an account, shown by its network, last four digits, expiry and status (`cards` table).
_Avoid_: payment method

**Amount in cents**:
Every money value in the app: a signed integer number of euro cents (the `Cents` type in `src/types/bank.ts`). It becomes euros only when formatted for display.
_Avoid_: price, float amount
