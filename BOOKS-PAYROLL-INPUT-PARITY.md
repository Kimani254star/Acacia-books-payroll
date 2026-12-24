# Books Payroll input alignment

This build keeps the existing CSV import/export tools and adds the Books-style monthly Earnings & Allowances data-entry workflow to the Earnings & Allowances submodule.

The input form follows the Books `saveEarningsDraft` record structure: employee, month, basic pay, house allowance, transport allowance, overtime pay, bonus pay, other benefits, Sacco loan, company loan, HELB loan, and other loan. Gross pay and total loan deductions are calculated when saving. A saved monthly entry is available to the pay-run earnings lookup and can be deleted from the entry table.

Employee profile input already includes the Books employee fields (name, employee number/ID, position/job title, department, email, phone, employment/join date, salary/basic pay), with additional Payroll fields for statutory and bank processing.

Other Payroll submodules retain their existing data-entry forms and calculations in this build; this update does not claim that every field-level workflow has been independently regression-tested against Books.
