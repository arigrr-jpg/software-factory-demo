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

**Category** (Categoría):
The spending group a transaction belongs to, such as Vivienda or Supermercado (`categories` table).
_Avoid_: tag, type

**Monthly summary** (Resumen mensual):
The external credits, debits and net saving of one month across all accounts, with its top three spending categories and the difference with the previous month. A month is the `YYYY-MM` of the transactions' booking date.
_Avoid_: extracto, informe

**Card** (Tarjeta):
A debit or credit card linked to an account, shown by its network, last four digits, expiry and status (`cards` table).
_Avoid_: payment method

**Amount in cents**:
Every money value in the app: a signed integer number of euro cents. It becomes euros only when formatted for display.
_Avoid_: price, float amount

**Holding** (Posición):
Whole units of one instrument (Acción, ETF or Fondo) in the customer's investment portfolio, with its average cost and one fixed price per unit in cents (`holdings` table). It is not tied to an account, its trades are not transactions, and it does not count in the global position.
_Avoid_: position, asset, stock

**Portfolio** (Cartera, shown under Inversiones):
All of the customer's holdings: their market value (units × price), what was invested (units × average cost) and the gain between them, on `/investments`.
_Avoid_: trading, investments as a data name

**Portfolio weight** (Peso en la cartera):
A holding's market value as a percent of the whole portfolio's market value, for display only; money stays in cents.
_Avoid_: share, allocation
