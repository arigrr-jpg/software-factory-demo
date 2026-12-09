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

**Card** (Tarjeta):
A debit or credit card linked to an account, shown by its network, last four digits, expiry and status (`cards` table).
_Avoid_: payment method

**Amount in cents**:
Every money value in the app: a signed integer number of euro cents. It becomes euros only when formatted for display.
_Avoid_: price, float amount

**Savings goal** (Hucha):
Money set aside inside a savings account for one purpose, with a name that is unique per account, a target, an opening amount, a start date and an optional deadline (`savings_goals` table). A credit can be tagged with the goal it goes to.
_Avoid_: piggyBank, goal, pot

**Target** (Objetivo):
The amount in cents a savings goal aims for, always > 0.
_Avoid_: goal amount, objective

**Saved amount** (Ahorrado):
A savings goal's opening amount plus the credits tagged with it, in cents. It is computed, never stored.
_Avoid_: progress, goal balance

**Achieved** (Conseguida):
A savings goal whose saved amount is at least its target.
_Avoid_: completed, done

**Deadline** (Fecha límite):
The optional date by which a savings goal's target should be reached.
_Avoid_: due date, end date

**Overdue** (Fuera de plazo):
A savings goal past its deadline that is not achieved.
_Avoid_: expired, late

**Pace** (Ritmo):
Whether a savings goal's saved amount is ahead of, on track with or behind a straight line from the start date to the deadline, and by how many cents.
_Avoid_: rhythm, speed, projection

**Reference date** (Fecha de referencia):
The latest booking date in the database, used as "today" for pace and overdue. Never the system clock.
_Avoid_: today, current date, now

**Unassigned** (Sin asignar):
The part of a savings account's balance that is in no savings goal, interest included. It is 0 when the goals add up to more than the balance.
_Avoid_: free balance, remainder, leftover
