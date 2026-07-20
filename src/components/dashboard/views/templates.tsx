"use client";

import { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  FileText,
  Briefcase,
  Home,
  Building,
  Lightbulb,
  Handshake,
  PenTool,
  ShoppingCart,
  Landmark,
  Lightbulb as LightbulbIcon,
  ClipboardList,
  Users,
  Loader2,
  Sparkles,
  Copy,
  Download,
  Star,
  StarOff,
  Clock,
  FileStack,
  Layers,
  X,
  FileCheck2,
  Calendar,
  MapPin,
  User as UserIcon,
  Gavel,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";

// ---------- Types ----------
type TemplateCategory =
  | "Contracts"
  | "Employment"
  | "Real Estate"
  | "Corporate"
  | "IP"
  | "Other";

type LucideIcon = typeof FileText;

interface TemplateVariable {
  key: string;
  label: string;
  placeholder: string;
  type?: "text" | "date";
}

interface LegalTemplate {
  id: string;
  name: string;
  description: string;
  category: TemplateCategory;
  icon: LucideIcon;
  templateText: string;
  variables: TemplateVariable[];
}

interface GeneratedClause {
  title: string;
  description: string;
}

interface GeneratedDoc {
  content: string;
  summary: string;
  keyClauses: GeneratedClause[];
}

// ---------- Template data ----------
const templates: LegalTemplate[] = [
  {
    id: "nda",
    name: "Non-Disclosure Agreement",
    description:
      "Protect confidential information shared between two parties during business discussions.",
    category: "Contracts",
    icon: FileText,
    variables: [
      { key: "PARTY_A", label: "Disclosing Party", placeholder: "Acme Inc." },
      { key: "PARTY_B", label: "Receiving Party", placeholder: "Beta Corp." },
      { key: "DATE", label: "Effective Date", placeholder: "", type: "date" },
      { key: "JURISDICTION", label: "Jurisdiction", placeholder: "California, USA" },
      { key: "PURPOSE", label: "Purpose", placeholder: "Evaluating a potential partnership" },
    ],
    templateText: `NON-DISCLOSURE AGREEMENT

This Non-Disclosure Agreement ("Agreement") is entered into on {{DATE}}, by and between {{PARTY_A}} ("Disclosing Party") and {{PARTY_B}} ("Receiving Party").

1. PURPOSE
The parties wish to explore a business opportunity relating to {{PURPOSE}} (the "Purpose"), and in connection therewith, the Disclosing Party may disclose certain confidential and proprietary information to the Receiving Party.

2. DEFINITION OF CONFIDENTIAL INFORMATION
"Confidential Information" means any and all non-public information disclosed by the Disclosing Party, whether in written, oral, electronic, or other form, including but not limited to business plans, financial information, customer lists, trade secrets, technical data, and know-how.

3. OBLIGATIONS OF RECEIVING PARTY
The Receiving Party agrees to:
(a) hold the Confidential Information in strict confidence;
(b) not disclose, distribute, or otherwise make available any Confidential Information to any third party without prior written consent;
(c) use the Confidential Information solely for the Purpose stated above;
(d) protect the Confidential Information with at least the same degree of care it uses to protect its own confidential information, but no less than reasonable care.

4. EXCLUSIONS
Confidential Information does not include information that:
(a) is or becomes publicly available through no fault of the Receiving Party;
(b) was rightfully in the Receiving Party's possession prior to disclosure;
(c) is independently developed without reference to the Confidential Information;
(d) is rightfully received from a third party without breach of any obligation of confidentiality.

5. TERM
The obligations under this Agreement shall survive for a period of three (3) years from the date of disclosure.

6. GOVERNING LAW
This Agreement shall be governed by and construed in accordance with the laws of {{JURISDICTION}}.

7. MISCELLANEOUS
This Agreement represents the entire understanding between the parties regarding the subject matter hereof and may only be amended in writing signed by both parties.

IN WITNESS WHEREOF, the parties have executed this Agreement as of the date first written above.

{{PARTY_A}}
By: ____________________
Name:
Title:

{{PARTY_B}}
By: ____________________
Name:
Title:`,
  },
  {
    id: "employment",
    name: "Employment Agreement",
    description:
      "Formal employment contract outlining role, compensation, benefits, and termination terms.",
    category: "Employment",
    icon: Briefcase,
    variables: [
      { key: "PARTY_A", label: "Employer", placeholder: "Acme Inc." },
      { key: "PARTY_B", label: "Employee Name", placeholder: "Jane Smith" },
      { key: "DATE", label: "Start Date", placeholder: "", type: "date" },
      { key: "JURISDICTION", label: "Jurisdiction", placeholder: "New York, USA" },
      { key: "POSITION", label: "Job Title", placeholder: "Senior Software Engineer" },
      { key: "SALARY", label: "Annual Salary", placeholder: "$120,000 USD" },
    ],
    templateText: `EMPLOYMENT AGREEMENT

This Employment Agreement ("Agreement") is made and entered into on {{DATE}}, by and between {{PARTY_A}} ("Employer") and {{PARTY_B}} ("Employee").

1. POSITION AND DUTIES
Employer hereby employs Employee in the position of {{POSITION}}. Employee shall perform such duties as are customary for the position and as may be assigned by Employer from time to time.

2. COMPENSATION
Employer shall pay Employee an annual base salary of {{SALARY}}, payable in accordance with Employer's standard payroll practices, less applicable taxes and withholdings.

3. WORKING HOURS
Employee's regular working hours shall be Monday through Friday, 9:00 AM to 5:00 PM, with one hour for lunch, unless otherwise agreed.

4. BENEFITS
Employee shall be eligible to participate in Employer's standard benefit plans, including health insurance, paid time off, and retirement plans, subject to the terms of those plans.

5. CONFIDENTIALITY
Employee acknowledges that during employment, they may have access to confidential information. Employee agrees to maintain the confidentiality of all such information during and after the term of employment.

6. INTELLECTUAL PROPERTY
All inventions, discoveries, and works of authorship created by Employee within the scope of employment shall be the sole and exclusive property of Employer.

7. TERMINATION
Either party may terminate this Agreement with written notice of thirty (30) days. Employer may terminate this Agreement immediately for cause, including but not limited to misconduct, negligence, or breach of this Agreement.

8. NON-COMPETE
For a period of twelve (12) months following termination, Employee shall not engage in any business that directly competes with Employer within {{JURISDICTION}}.

9. GOVERNING LAW
This Agreement shall be governed by and construed in accordance with the laws of {{JURISDICTION}}.

IN WITNESS WHEREOF, the parties have executed this Agreement as of the date first written above.

Employer: {{PARTY_A}}
By: ____________________

Employee: {{PARTY_B}}
Signature: ____________________`,
  },
  {
    id: "service",
    name: "Service Agreement",
    description:
      "Define terms for service providers and clients including scope, payment, and deliverables.",
    category: "Contracts",
    icon: FileCheck2,
    variables: [
      { key: "PARTY_A", label: "Client", placeholder: "Acme Inc." },
      { key: "PARTY_B", label: "Service Provider", placeholder: "Jane Doe LLC" },
      { key: "DATE", label: "Effective Date", placeholder: "", type: "date" },
      { key: "JURISDICTION", label: "Jurisdiction", placeholder: "Texas, USA" },
      { key: "SERVICES", label: "Services Description", placeholder: "Web development and maintenance" },
      { key: "SALARY", label: "Total Fee", placeholder: "$25,000 USD" },
    ],
    templateText: `SERVICE AGREEMENT

This Service Agreement ("Agreement") is entered into on {{DATE}}, by and between {{PARTY_A}} ("Client") and {{PARTY_B}} ("Provider").

1. SERVICES
Provider agrees to perform the following services for Client: {{SERVICES}} (the "Services").

2. TERM
This Agreement shall commence on {{DATE}} and continue until the Services are complete, unless terminated earlier in accordance with this Agreement.

3. COMPENSATION
Client agrees to pay Provider a total fee of {{SALARY}} for the Services. Payment shall be made as follows: fifty percent (50%) upon execution of this Agreement and fifty percent (50%) upon completion of the Services.

4. SCOPE OF WORK
The Services shall be performed in a professional and workmanlike manner, consistent with industry standards. Any changes to the scope of work shall be agreed upon in writing by both parties.

5. CONFIDENTIALITY
Each party agrees to keep confidential all proprietary information received from the other party during the term of this Agreement and for a period of two (2) years thereafter.

6. INTELLECTUAL PROPERTY
All deliverables created by Provider in the course of providing the Services shall become the property of Client upon full payment.

7. WARRANTIES
Provider warrants that the Services will be performed in a competent and professional manner. Provider does not guarantee any specific results.

8. LIMITATION OF LIABILITY
Neither party shall be liable for indirect, incidental, or consequential damages arising out of this Agreement.

9. TERMINATION
Either party may terminate this Agreement with thirty (30) days written notice. Upon termination, Provider shall be compensated for Services rendered up to the date of termination.

10. GOVERNING LAW
This Agreement shall be governed by the laws of {{JURISDICTION}}.

IN WITNESS WHEREOF, the parties have executed this Agreement.

Client: {{PARTY_A}}
By: ____________________

Provider: {{PARTY_B}}
By: ____________________`,
  },
  {
    id: "lease",
    name: "Lease Agreement",
    description:
      "Residential or commercial property lease covering rent, deposit, and tenant obligations.",
    category: "Real Estate",
    icon: Home,
    variables: [
      { key: "PARTY_A", label: "Landlord", placeholder: "Property Owner LLC" },
      { key: "PARTY_B", label: "Tenant", placeholder: "John Doe" },
      { key: "DATE", label: "Lease Start Date", placeholder: "", type: "date" },
      { key: "JURISDICTION", label: "Jurisdiction", placeholder: "Florida, USA" },
      { key: "POSITION", label: "Property Address", placeholder: "123 Main St, Apt 4B, Miami, FL" },
      { key: "SALARY", label: "Monthly Rent", placeholder: "$2,500 USD" },
    ],
    templateText: `LEASE AGREEMENT

This Lease Agreement ("Lease") is made on {{DATE}}, by and between {{PARTY_A}} ("Landlord") and {{PARTY_B}} ("Tenant").

1. PREMISES
Landlord hereby leases to Tenant the property located at {{POSITION}} (the "Premises").

2. TERM
The term of this Lease shall be for twelve (12) months commencing on {{DATE}} and ending on the same date in the following year, unless otherwise extended or terminated as provided herein.

3. RENT
Tenant agrees to pay Landlord monthly rent of {{SALARY}} due on the first day of each month. Rent shall be paid without demand and without any deduction or set-off.

4. SECURITY DEPOSIT
Tenant shall pay a security deposit equal to one month's rent upon execution of this Lease. The security deposit shall be returned to Tenant within thirty (30) days of termination, less any deductions for damages or unpaid rent.

5. USE OF PREMISES
The Premises shall be used solely as a private residence. Tenant shall not use the Premises for any unlawful purpose or in any way that creates a nuisance.

6. MAINTENANCE AND REPAIRS
Tenant shall keep the Premises in clean and good condition. Tenant shall be responsible for damages caused by Tenant or Tenant's guests, excluding normal wear and tear.

7. UTILITIES
Tenant shall be responsible for paying all utilities, including electricity, water, gas, internet, and trash collection, unless otherwise specified.

8. PETS
No pets shall be kept on the Premises without the prior written consent of the Landlord.

9. ENTRY BY LANDLORD
Landlord may enter the Premises with twenty-four (24) hours' notice for inspection, repairs, or showing to prospective tenants.

10. GOVERNING LAW
This Lease shall be governed by the laws of {{JURISDICTION}}.

IN WITNESS WHEREOF, the parties have executed this Lease.

Landlord: {{PARTY_A}}
Signature: ____________________

Tenant: {{PARTY_B}}
Signature: ____________________`,
  },
  {
    id: "partnership",
    name: "Partnership Agreement",
    description:
      "Establish terms for business partnerships including profit sharing and responsibilities.",
    category: "Corporate",
    icon: Handshake,
    variables: [
      { key: "PARTY_A", label: "Partner 1", placeholder: "Alex Johnson" },
      { key: "PARTY_B", label: "Partner 2", placeholder: "Sam Williams" },
      { key: "DATE", label: "Effective Date", placeholder: "", type: "date" },
      { key: "JURISDICTION", label: "Jurisdiction", placeholder: "Delaware, USA" },
      { key: "POSITION", label: "Business Name", placeholder: "JS Ventures LLC" },
      { key: "PURPOSE", label: "Business Purpose", placeholder: "Real estate investment" },
    ],
    templateText: `PARTNERSHIP AGREEMENT

This Partnership Agreement is made on {{DATE}}, by and between {{PARTY_A}} and {{PARTY_B}} (collectively, the "Partners").

1. PARTNERSHIP NAME
The Partners hereby form a partnership under the name of {{POSITION}} (the "Partnership").

2. PURPOSE
The purpose of the Partnership is to engage in the business of {{PURPOSE}} and any other lawful business activities agreed upon by the Partners.

3. CAPITAL CONTRIBUTIONS
Each Partner shall contribute equal capital to the Partnership as agreed upon in writing. Additional contributions may be required by mutual agreement.

4. PROFIT AND LOSS SHARING
Profits and losses of the Partnership shall be shared equally between the Partners, unless otherwise agreed in writing.

5. MANAGEMENT AND DUTIES
Both Partners shall have equal rights in the management of the Partnership. Each Partner shall devote such time and effort as is reasonably necessary for the conduct of the Partnership business.

6. BANKING
All Partnership funds shall be deposited in a bank account in the name of the Partnership. Withdrawals shall require the signatures of both Partners.

7. BOOKS AND RECORDS
Complete and accurate books shall be maintained at the principal office of the Partnership and shall be available for inspection by either Partner at all times.

8. WITHDRAWAL OF PARTNER
A Partner may withdraw from the Partnership upon sixty (60) days written notice. The withdrawing Partner shall be entitled to the value of their capital account as of the date of withdrawal.

9. DISSOLUTION
Upon dissolution, the Partnership assets shall be liquidated, debts paid, and remaining assets distributed equally between the Partners.

10. GOVERNING LAW
This Agreement shall be governed by the laws of {{JURISDICTION}}.

IN WITNESS WHEREOF, the Partners have executed this Agreement.

Partner 1: {{PARTY_A}}
Signature: ____________________

Partner 2: {{PARTY_B}}
Signature: ____________________`,
  },
  {
    id: "freelance",
    name: "Freelance Contract",
    description:
      "Independent contractor agreement for freelancers and consultants with milestone-based payments.",
    category: "Contracts",
    icon: PenTool,
    variables: [
      { key: "PARTY_A", label: "Client", placeholder: "StartupCo" },
      { key: "PARTY_B", label: "Freelancer", placeholder: "Maria Garcia" },
      { key: "DATE", label: "Start Date", placeholder: "", type: "date" },
      { key: "JURISDICTION", label: "Jurisdiction", placeholder: "California, USA" },
      { key: "SERVICES", label: "Project Description", placeholder: "Brand identity and logo design" },
      { key: "SALARY", label: "Project Fee", placeholder: "$5,000 USD" },
    ],
    templateText: `FREELANCE CONTRACT

This Freelance Contract ("Contract") is entered into on {{DATE}}, by and between {{PARTY_A}} ("Client") and {{PARTY_B}} ("Freelancer").

1. SERVICES
Freelancer agrees to provide the following services to Client: {{SERVICES}} (the "Services").

2. COMPENSATION
Client agrees to pay Freelancer a total fee of {{SALARY}} for the Services, payable as follows:
(a) 50% upon signing of this Contract;
(b) 50% upon final delivery and acceptance of the Services.

3. TIMELINE
Freelancer shall deliver the Services within a reasonable timeframe agreed upon by both parties. Any delays due to Client feedback or change requests shall extend the delivery timeline accordingly.

4. REVISIONS
The fee includes up to two (2) rounds of revisions. Additional revisions shall be billed at an hourly rate to be agreed upon.

5. INDEPENDENT CONTRACTOR
Freelancer is an independent contractor and not an employee of Client. Freelancer is responsible for their own taxes, insurance, and benefits.

6. INTELLECTUAL PROPERTY
Upon receipt of full payment, all intellectual property rights in the deliverables shall transfer to Client. Freelancer retains the right to display the work in their portfolio.

7. CONFIDENTIALITY
Both parties agree to keep confidential any proprietary information shared during the course of this engagement.

8. TERMINATION
Either party may terminate this Contract with seven (7) days written notice. Upon termination, Freelancer shall be paid for work completed up to the termination date.

9. GOVERNING LAW
This Contract shall be governed by the laws of {{JURISDICTION}}.

IN WITNESS WHEREOF, the parties have executed this Contract.

Client: {{PARTY_A}}
Signature: ____________________

Freelancer: {{PARTY_B}}
Signature: ____________________`,
  },
  {
    id: "sales",
    name: "Sales Contract",
    description:
      "Agreement for the sale of goods including delivery, warranty, and payment terms.",
    category: "Contracts",
    icon: ShoppingCart,
    variables: [
      { key: "PARTY_A", label: "Seller", placeholder: "Manufacturing Co." },
      { key: "PARTY_B", label: "Buyer", placeholder: "Retail Store Inc." },
      { key: "DATE", label: "Date of Agreement", placeholder: "", type: "date" },
      { key: "JURISDICTION", label: "Jurisdiction", placeholder: "Illinois, USA" },
      { key: "SERVICES", label: "Goods Description", placeholder: "1,000 units of Widget X-200" },
      { key: "SALARY", label: "Total Price", placeholder: "$50,000 USD" },
    ],
    templateText: `SALES CONTRACT

This Sales Contract ("Contract") is made on {{DATE}}, by and between {{PARTY_A}} ("Seller") and {{PARTY_B}} ("Buyer").

1. GOODS
Seller agrees to sell and Buyer agrees to purchase the following goods: {{SERVICES}} (the "Goods").

2. PRICE
The total purchase price for the Goods shall be {{SALARY}}, payable in accordance with the terms set forth herein.

3. PAYMENT TERMS
Buyer shall pay fifty percent (50%) of the total price as a deposit upon execution of this Contract, and the remaining fifty percent (50%) upon delivery of the Goods.

4. DELIVERY
Seller shall deliver the Goods to Buyer within thirty (30) days of receiving the deposit, unless otherwise agreed. Delivery shall be made to the address specified by Buyer.

5. INSPECTION AND ACCEPTANCE
Buyer shall inspect the Goods within five (5) business days of delivery. Any defects or discrepancies must be reported to Seller in writing within that period.

6. WARRANTY
Seller warrants that the Goods shall be free from defects in materials and workmanship for a period of twelve (12) months from the date of delivery.

7. TITLE AND RISK OF LOSS
Title and risk of loss shall pass to Buyer upon delivery of the Goods to the designated delivery address.

8. LIMITATION OF LIABILITY
Seller's liability under this Contract shall not exceed the purchase price of the Goods. Seller shall not be liable for indirect or consequential damages.

9. GOVERNING LAW
This Contract shall be governed by the laws of {{JURISDICTION}}.

IN WITNESS WHEREOF, the parties have executed this Contract.

Seller: {{PARTY_A}}
By: ____________________

Buyer: {{PARTY_B}}
By: ____________________`,
  },
  {
    id: "loan",
    name: "Loan Agreement",
    description:
      "Formalize lending terms including interest rate, repayment schedule, and default provisions.",
    category: "Contracts",
    icon: Landmark,
    variables: [
      { key: "PARTY_A", label: "Lender", placeholder: "Capital Fund LLC" },
      { key: "PARTY_B", label: "Borrower", placeholder: "John Doe" },
      { key: "DATE", label: "Date of Agreement", placeholder: "", type: "date" },
      { key: "JURISDICTION", label: "Jurisdiction", placeholder: "New York, USA" },
      { key: "SALARY", label: "Loan Amount", placeholder: "$50,000 USD" },
      { key: "PURPOSE", label: "Loan Purpose", placeholder: "Small business expansion" },
    ],
    templateText: `LOAN AGREEMENT

This Loan Agreement ("Agreement") is made on {{DATE}}, by and between {{PARTY_A}} ("Lender") and {{PARTY_B}} ("Borrower").

1. LOAN AMOUNT
Lender agrees to lend Borrower the principal amount of {{SALARY}} (the "Loan").

2. PURPOSE
The Loan shall be used by Borrower for the following purpose: {{PURPOSE}}.

3. INTEREST
The Loan shall accrue interest at the rate of eight percent (8%) per annum, computed on the outstanding principal balance.

4. REPAYMENT
Borrower shall repay the Loan in equal monthly installments of principal and interest over a period of thirty-six (36) months, commencing on the first day of the month following the date of this Agreement.

5. PREPAYMENT
Borrower may prepay the Loan in whole or in part at any time without penalty.

6. DEFAULT
Borrower shall be in default of this Agreement if any payment is not made within ten (10) days of its due date, or if Borrower breaches any other provision of this Agreement.

7. REMEDIES
Upon default, Lender may declare the entire outstanding balance immediately due and payable, and may pursue any other remedies available at law or in equity.

8. GOVERNING LAW
This Agreement shall be governed by the laws of {{JURISDICTION}}.

IN WITNESS WHEREOF, the parties have executed this Agreement.

Lender: {{PARTY_A}}
Signature: ____________________

Borrower: {{PARTY_B}}
Signature: ____________________`,
  },
  {
    id: "ip-assignment",
    name: "IP Assignment Agreement",
    description:
      "Transfer ownership of intellectual property rights from creator to another party.",
    category: "IP",
    icon: LightbulbIcon,
    variables: [
      { key: "PARTY_A", label: "Assignor (Creator)", placeholder: "Jane Smith" },
      { key: "PARTY_B", label: "Assignee (Company)", placeholder: "TechCorp Inc." },
      { key: "DATE", label: "Effective Date", placeholder: "", type: "date" },
      { key: "JURISDICTION", label: "Jurisdiction", placeholder: "California, USA" },
      { key: "SERVICES", label: "IP Description", placeholder: "Software source code and related documentation" },
      { key: "SALARY", label: "Consideration", placeholder: "$10,000 USD" },
    ],
    templateText: `INTELLECTUAL PROPERTY ASSIGNMENT AGREEMENT

This Intellectual Property Assignment Agreement ("Agreement") is made on {{DATE}}, by and between {{PARTY_A}} ("Assignor") and {{PARTY_B}} ("Assignee").

1. ASSIGNMENT
Assignor hereby irrevocably assigns, transfers, and conveys to Assignee all right, title, and interest in and to the following intellectual property: {{SERVICES}} (the "IP").

2. CONSIDERATION
In consideration for the assignment of the IP, Assignee shall pay Assignor the sum of {{SALARY}}.

3. SCOPE OF ASSIGNMENT
The assignment includes all copyrights, trademarks, patents, trade secrets, and any other intellectual property rights, together with the right to apply for the same in any jurisdiction worldwide.

4. WARRANTIES
Assignor warrants that:
(a) Assignor is the sole owner of the IP;
(b) the IP is free of any liens, claims, or encumbrances;
(c) the IP does not infringe upon the rights of any third party;
(d) Assignor has the full right and authority to assign the IP.

5. FURTHER ASSURANCES
Assignor agrees to execute any additional documents and take any actions reasonably requested by Assignee to perfect or enforce Assignee's rights in the IP.

6. GOVERNING LAW
This Agreement shall be governed by the laws of {{JURISDICTION}}.

IN WITNESS WHEREOF, the parties have executed this Agreement.

Assignor: {{PARTY_A}}
Signature: ____________________

Assignee: {{PARTY_B}}
By: ____________________`,
  },
  {
    id: "mou",
    name: "Memorandum of Understanding",
    description:
      "Preliminary agreement outlining the intent of parties to collaborate on a project.",
    category: "Corporate",
    icon: ClipboardList,
    variables: [
      { key: "PARTY_A", label: "Party A", placeholder: "University of Tech" },
      { key: "PARTY_B", label: "Party B", placeholder: "Research Labs Inc." },
      { key: "DATE", label: "Effective Date", placeholder: "", type: "date" },
      { key: "JURISDICTION", label: "Jurisdiction", placeholder: "Massachusetts, USA" },
      { key: "PURPOSE", label: "Collaboration Purpose", placeholder: "Joint research on AI applications" },
    ],
    templateText: `MEMORANDUM OF UNDERSTANDING

This Memorandum of Understanding ("MOU") is made on {{DATE}}, by and between {{PARTY_A}} and {{PARTY_B}} (each a "Party" and together, the "Parties").

1. PURPOSE
The purpose of this MOU is to outline the mutual intentions of the Parties to collaborate on {{PURPOSE}} (the "Collaboration").

2. SCOPE OF COLLABORATION
The Parties intend to work together on activities including, but not limited to:
(a) joint research and development;
(b) sharing of resources and expertise;
(c) co-publication of research findings;
(d) exchange of personnel as mutually agreed.

3. ROLES AND RESPONSIBILITIES
Each Party shall designate a primary contact person responsible for coordinating the Collaboration. The specific roles and responsibilities of each Party shall be defined in subsequent formal agreements.

4. TERM
This MOU shall be effective as of {{DATE}} and shall remain in effect for a period of two (2) years, unless extended by mutual written agreement.

5. CONFIDENTIALITY
Each Party agrees to maintain the confidentiality of any proprietary information shared by the other Party in connection with this Collaboration.

6. NON-BINDING NATURE
This MOU is a statement of intent only and does not create any legally binding obligations on either Party, except for the confidentiality provisions herein. Any binding commitments shall be set forth in a separate formal agreement.

7. GOVERNING LAW
This MOU shall be governed by the laws of {{JURISDICTION}}.

IN WITNESS WHEREOF, the Parties have executed this MOU.

Party A: {{PARTY_A}}
By: ____________________

Party B: {{PARTY_B}}
By: ____________________`,
  },
  {
    id: "consulting",
    name: "Consulting Agreement",
    description:
      "Engage a consultant to provide expert advisory services with clear deliverables and fees.",
    category: "Contracts",
    icon: Lightbulb,
    variables: [
      { key: "PARTY_A", label: "Client", placeholder: "Enterprise Corp" },
      { key: "PARTY_B", label: "Consultant", placeholder: "Strategic Advisory LLC" },
      { key: "DATE", label: "Effective Date", placeholder: "", type: "date" },
      { key: "JURISDICTION", label: "Jurisdiction", placeholder: "Washington, USA" },
      { key: "SERVICES", label: "Consulting Services", placeholder: "Market entry strategy consulting" },
      { key: "SALARY", label: "Hourly Rate / Fee", placeholder: "$250/hour USD" },
    ],
    templateText: `CONSULTING AGREEMENT

This Consulting Agreement ("Agreement") is made on {{DATE}}, by and between {{PARTY_A}} ("Client") and {{PARTY_B}} ("Consultant").

1. SERVICES
Consultant agrees to provide the following consulting services to Client: {{SERVICES}} (the "Services").

2. TERM
This Agreement shall commence on {{DATE}} and continue for a period of six (6) months, unless terminated earlier as provided herein.

3. COMPENSATION
Client shall pay Consultant for the Services at the rate of {{SALARY}}. Consultant shall submit monthly invoices detailing the hours worked and services performed.

4. EXPENSES
Client shall reimburse Consultant for reasonable out-of-pocket expenses incurred in connection with the Services, provided such expenses are pre-approved by Client.

5. INDEPENDENT CONTRACTOR
Consultant is an independent contractor and not an employee of Client. Consultant is responsible for their own taxes and benefits.

6. CONFIDENTIALITY
Consultant agrees to keep confidential all proprietary information of Client obtained during the engagement and shall not disclose such information to any third party.

7. INTELLECTUAL PROPERTY
All work product created by Consultant in the course of providing the Services shall be the property of Client upon full payment.

8. TERMINATION
Either party may terminate this Agreement with thirty (30) days written notice. Upon termination, Consultant shall be paid for services rendered up to the date of termination.

9. GOVERNING LAW
This Agreement shall be governed by the laws of {{JURISDICTION}}.

IN WITNESS WHEREOF, the parties have executed this Agreement.

Client: {{PARTY_A}}
By: ____________________

Consultant: {{PARTY_B}}
By: ____________________`,
  },
  {
    id: "vendor",
    name: "Vendor Agreement",
    description:
      "Establish terms with vendors supplying goods or services to your business on an ongoing basis.",
    category: "Corporate",
    icon: Building,
    variables: [
      { key: "PARTY_A", label: "Company", placeholder: "Acme Inc." },
      { key: "PARTY_B", label: "Vendor", placeholder: "Supply Co. LLC" },
      { key: "DATE", label: "Effective Date", placeholder: "", type: "date" },
      { key: "JURISDICTION", label: "Jurisdiction", placeholder: "Texas, USA" },
      { key: "SERVICES", label: "Goods/Services", placeholder: "Office supplies and equipment" },
      { key: "SALARY", label: "Estimated Annual Spend", placeholder: "$100,000 USD" },
    ],
    templateText: `VENDOR AGREEMENT

This Vendor Agreement ("Agreement") is entered into on {{DATE}}, by and between {{PARTY_A}} ("Company") and {{PARTY_B}} ("Vendor").

1. SCOPE
Vendor agrees to supply Company with the following goods/services: {{SERVICES}} (the "Products").

2. TERM
This Agreement shall commence on {{DATE}} and remain in effect for one (1) year, renewable upon mutual agreement.

3. PRICING AND PAYMENT
Pricing for Products shall be as agreed in individual purchase orders. Company estimates an annual spend of {{SALARY}}. Vendor shall invoice Company monthly, and payment shall be due within thirty (30) days of receipt of invoice.

4. DELIVERY
Vendor shall deliver Products in accordance with the delivery schedule specified in each purchase order. Late deliveries may subject Vendor to penalties as outlined in the purchase order.

5. QUALITY STANDARDS
All Products shall conform to the specifications agreed upon and shall be free from defects. Vendor shall replace any defective Products at no additional cost.

6. WARRANTIES
Vendor warrants that the Products shall be fit for their intended purpose and shall conform to applicable industry standards.

7. INDEMNIFICATION
Vendor agrees to indemnify and hold harmless Company from any claims, damages, or liabilities arising out of Vendor's Products or breach of this Agreement.

8. CONFIDENTIALITY
Both parties agree to keep confidential any proprietary information shared during the course of this Agreement.

9. TERMINATION
Either party may terminate this Agreement with sixty (60) days written notice. Upon termination, Vendor shall complete any pending orders.

10. GOVERNING LAW
This Agreement shall be governed by the laws of {{JURISDICTION}}.

IN WITNESS WHEREOF, the parties have executed this Agreement.

Company: {{PARTY_A}}
By: ____________________

Vendor: {{PARTY_B}}
By: ____________________`,
  },
];

// ---------- Constants & Helpers ----------
const categories: (TemplateCategory | "All")[] = [
  "All",
  "Contracts",
  "Employment",
  "Real Estate",
  "Corporate",
  "IP",
  "Other",
];

const categoryBadgeClass: Record<TemplateCategory, string> = {
  Contracts: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
  Employment: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300",
  "Real Estate": "bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300",
  Corporate: "bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300",
  IP: "bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300",
  Other: "bg-stone-100 text-stone-800 dark:bg-stone-800/40 dark:text-stone-300",
};

const FAVORITES_KEY = "lexai_template_favorites";
const RECENTS_KEY = "lexai_template_recents";

function loadStringArray(key: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function saveStringArray(key: string, arr: string[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(arr));
  } catch {
    /* ignore */
  }
}

function highlightPlaceholders(text: string) {
  // Split text by {{...}} placeholders and render them with highlight
  const parts = text.split(/(\{\{[^}]+\}\})/g);
  return parts.map((part, idx) => {
    if (/^\{\{[^}]+\}\}$/.test(part)) {
      return (
        <span
          key={idx}
          className="rounded bg-primary/15 px-1.5 py-0.5 font-semibold text-primary"
        >
          {part}
        </span>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function downloadText(filename: string, text: string) {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ---------- Component ----------
export function TemplatesView() {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<TemplateCategory | "All">("All");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [recents, setRecents] = useState<string[]>([]);
  const [previewTemplate, setPreviewTemplate] = useState<LegalTemplate | null>(null);
  const [variables, setVariables] = useState<Record<string, string>>({});
  const [generated, setGenerated] = useState<GeneratedDoc | null>(null);
  const [generating, setGenerating] = useState(false);
  const [loading, setLoading] = useState(true);

  // Load favorites and recents from localStorage on mount
  useEffect(() => {
    setFavorites(loadStringArray(FAVORITES_KEY));
    setRecents(loadStringArray(RECENTS_KEY));
    // Simulate loading state for skeleton
    const t = setTimeout(() => setLoading(false), 400);
    return () => clearTimeout(t);
  }, []);

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const next = prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id];
      saveStringArray(FAVORITES_KEY, next);
      return next;
    });
  };

  const addRecent = (id: string) => {
    setRecents((prev) => {
      const next = [id, ...prev.filter((x) => x !== id)].slice(0, 6);
      saveStringArray(RECENTS_KEY, next);
      return next;
    });
  };

  // Filter templates
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return templates.filter((t) => {
      const matchesCategory =
        activeCategory === "All" || t.category === activeCategory;
      const matchesQuery =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [query, activeCategory]);

  const openPreview = (template: LegalTemplate) => {
    setPreviewTemplate(template);
    setGenerated(null);
    const initialVars: Record<string, string> = {};
    template.variables.forEach((v) => {
      if (v.type === "date") {
        initialVars[v.key] = new Date().toISOString().split("T")[0];
      } else {
        initialVars[v.key] = "";
      }
    });
    setVariables(initialVars);
    addRecent(template.id);
  };

  const handleGenerate = async () => {
    if (!previewTemplate) return;
    // Validate required fields
    const missing = previewTemplate.variables.filter(
      (v) => !variables[v.key] || !variables[v.key].trim()
    );
    if (missing.length > 0) {
      toast.error(`Please fill in: ${missing.map((m) => m.label).join(", ")}`);
      return;
    }
    setGenerating(true);
    try {
      const res = await fetch("/api/templates/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templateId: previewTemplate.id,
          variables,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Generation failed");
      setGenerated(data.document);
      toast.success("Document generated with AI!");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to generate document"
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = () => {
    if (!generated) return;
    navigator.clipboard.writeText(generated.content);
    toast.success("Document copied to clipboard");
  };

  const handleDownload = () => {
    if (!generated || !previewTemplate) return;
    const filename = `${previewTemplate.name.replace(/\s+/g, "_")}.txt`;
    downloadText(filename, generated.content);
    toast.success("Document downloaded");
  };

  // Quick stats
  const stats = [
    {
      label: "Total Templates",
      value: templates.length,
      icon: FileStack,
      color: "text-primary",
      bg: "bg-primary/10",
    },
    {
      label: "Categories",
      value: new Set(templates.map((t) => t.category)).size,
      icon: Layers,
      color: "text-amber-600 dark:text-amber-400",
      bg: "bg-amber-100 dark:bg-amber-900/30",
    },
    {
      label: "Recently Used",
      value: recents.length,
      icon: Clock,
      color: "text-emerald-600 dark:text-emerald-400",
      bg: "bg-emerald-100 dark:bg-emerald-900/30",
    },
    {
      label: "Favorites",
      value: favorites.length,
      icon: Star,
      color: "text-orange-600 dark:text-orange-400",
      bg: "bg-orange-100 dark:bg-orange-900/30",
    },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold tracking-tight gradient-text">
          Legal Document Templates
        </h1>
        <p className="text-muted-foreground mt-1 flex items-center gap-1.5">
          <FileStack className="h-4 w-4" />
          Browse, customize, and generate professional legal documents with AI
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.08, duration: 0.3 }}
            className="animate-scale-in"
          >
            <Card className="card-hover card-glow">
              <CardContent className="p-4 lg:p-6">
                <div className="flex items-center gap-3">
                  <div
                    className={`h-10 w-10 rounded-xl ${stat.bg} flex items-center justify-center shrink-0`}
                  >
                    <stat.icon className={`h-5 w-5 ${stat.color}`} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-2xl font-bold">{stat.value}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {stat.label}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Search */}
      <Card className="glass-card">
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search templates by name, category, or description..."
              className="pl-10 h-11 glass-input"
            />
            {query && (
              <button
                onClick={() => setQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => {
          const isActive = activeCategory === cat;
          const count =
            cat === "All"
              ? templates.length
              : templates.filter((t) => t.category === cat).length;
          return (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-all active:scale-95 ${
                isActive
                  ? "gradient-bg text-white shadow-md shadow-primary/20"
                  : "border border-border/60 bg-background hover:border-primary/50 hover:bg-primary/5 hover:text-primary"
              }`}
            >
              {cat}
              <span
                className={`text-xs ${
                  isActive ? "text-white/70" : "text-muted-foreground"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Templates Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="overflow-hidden">
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="h-12 w-12 rounded-xl bg-muted animate-pulse" />
                  <div className="h-5 w-16 bg-muted rounded-full animate-pulse" />
                </div>
                <div className="h-5 w-3/4 bg-muted rounded animate-pulse" />
                <div className="h-3 w-full bg-muted rounded animate-pulse" />
                <div className="h-3 w-5/6 bg-muted rounded animate-pulse" />
                <div className="h-9 w-full bg-muted rounded mt-2 animate-pulse" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-16 text-center">
            <div className="h-16 w-16 rounded-2xl bg-muted/50 mx-auto mb-4 flex items-center justify-center">
              <Search className="h-8 w-8 text-muted-foreground/40" />
            </div>
            <h3 className="text-lg font-semibold mb-1">No templates found</h3>
            <p className="text-muted-foreground max-w-md mx-auto">
              Try adjusting your search query or selecting a different category
              to find the template you need.
            </p>
            <Button
              variant="outline"
              className="mt-4"
              onClick={() => {
                setQuery("");
                setActiveCategory("All");
              }}
            >
              Clear filters
            </Button>
          </CardContent>
        </Card>
      ) : (
        <motion.div
          layout
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          <AnimatePresence mode="popLayout">
            {filtered.map((template, i) => {
              const isFav = favorites.includes(template.id);
              const Icon = template.icon;
              return (
                <motion.div
                  key={template.id}
                  layout
                  initial={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.92 }}
                  transition={{ duration: 0.25, delay: i * 0.03 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                >
                  <Card className="card-hover card-glow h-full flex flex-col overflow-hidden">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="h-12 w-12 rounded-xl gradient-bg flex items-center justify-center shrink-0 shadow-md shadow-primary/20">
                          <Icon className="h-6 w-6 text-white" />
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Badge
                            className={`text-xs border-0 font-medium ${
                              categoryBadgeClass[template.category]
                            }`}
                          >
                            {template.category}
                          </Badge>
                          <button
                            onClick={() => toggleFavorite(template.id)}
                            className="rounded-md p-1 text-muted-foreground hover:text-orange-500 hover:bg-orange-50 dark:hover:bg-orange-950/30 transition-all active:scale-90"
                            aria-label={
                              isFav ? "Remove from favorites" : "Add to favorites"
                            }
                            title={isFav ? "Remove from favorites" : "Add to favorites"}
                          >
                            {isFav ? (
                              <Star className="h-4 w-4 fill-orange-500 text-orange-500" />
                            ) : (
                              <StarOff className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>
                      <CardTitle className="text-base font-semibold mt-2 leading-tight">
                        {template.name}
                      </CardTitle>
                      <CardDescription className="line-clamp-2 text-xs leading-relaxed">
                        {template.description}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="mt-auto pt-2">
                      <div className="flex items-center gap-3 text-xs text-muted-foreground mb-3">
                        <span className="inline-flex items-center gap-1">
                          <Layers className="h-3 w-3" />
                          {template.variables.length} fields
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <FileText className="h-3 w-3" />
                          ~{Math.max(1, Math.round(template.templateText.length / 500))}{" "}
                          pages
                        </span>
                      </div>
                      <Button
                        onClick={() => openPreview(template)}
                        className="w-full gradient-bg text-white"
                        size="sm"
                      >
                        <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                        Use Template
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Template Preview & Customization Dialog */}
      <Dialog
        open={!!previewTemplate}
        onOpenChange={(open) => {
          if (!open) {
            setPreviewTemplate(null);
            setGenerated(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
          {previewTemplate && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-xl">
                  <div className="h-9 w-9 rounded-lg gradient-bg flex items-center justify-center shrink-0">
                    <previewTemplate.icon className="h-5 w-5 text-white" />
                  </div>
                  {previewTemplate.name}
                </DialogTitle>
                <DialogDescription>
                  {previewTemplate.description}
                </DialogDescription>
              </DialogHeader>

              <div className="grid md:grid-cols-2 gap-4 overflow-hidden flex-1 min-h-0">
                {/* Left: Template Preview / Generated Output */}
                <div className="flex flex-col overflow-hidden min-h-0">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                      {generated ? (
                        <>
                          <FileCheck2 className="h-3.5 w-3.5 text-emerald-500" />
                          Generated Document
                        </>
                      ) : (
                        <>
                          <FileText className="h-3.5 w-3.5" />
                          Template Preview
                        </>
                      )}
                    </h4>
                    {generated && (
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 px-2 text-xs"
                          onClick={handleCopy}
                        >
                          <Copy className="h-3 w-3 mr-1" />
                          Copy
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 px-2 text-xs"
                          onClick={handleDownload}
                        >
                          <Download className="h-3 w-3 mr-1" />
                          Download
                        </Button>
                      </div>
                    )}
                  </div>
                  <ScrollArea className="flex-1 min-h-[300px] max-h-[60vh] rounded-lg border border-border/60 bg-white dark:bg-card shadow-inner">
                    <div className="p-4 text-xs leading-relaxed whitespace-pre-wrap font-mono">
                      {generated
                        ? generated.content
                        : highlightPlaceholders(previewTemplate.templateText)}
                    </div>
                  </ScrollArea>

                  {/* Summary + Key Clauses (only when generated) */}
                  {generated && (
                    <div className="mt-3 space-y-2 max-h-[20vh] overflow-y-auto scrollbar-thin pr-1">
                      <div className="rounded-lg border border-emerald-200/60 dark:border-emerald-800/40 bg-emerald-50/50 dark:bg-emerald-950/20 p-3">
                        <div className="flex items-start gap-2">
                          <Sparkles className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                          <div>
                            <p className="text-xs font-semibold text-emerald-900 dark:text-emerald-200 mb-0.5">
                              AI Summary
                            </p>
                            <p className="text-xs text-emerald-800 dark:text-emerald-300">
                              {generated.summary}
                            </p>
                          </div>
                        </div>
                      </div>
                      {generated.keyClauses.length > 0 && (
                        <div className="space-y-1.5">
                          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Key Clauses
                          </p>
                          {generated.keyClauses.map((clause, idx) => (
                            <div
                              key={idx}
                              className="rounded-md border border-border/60 bg-muted/30 p-2"
                            >
                              <p className="text-xs font-medium text-foreground">
                                {clause.title}
                              </p>
                              <p className="text-xs text-muted-foreground mt-0.5">
                                {clause.description}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Right: Customization Form */}
                <div className="flex flex-col overflow-hidden min-h-0">
                  <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Gavel className="h-3.5 w-3.5" />
                    Customize
                  </h4>
                  <ScrollArea className="flex-1 min-h-[300px] max-h-[60vh] pr-3">
                    <div className="space-y-3">
                      {previewTemplate.variables.map((v) => {
                        const IconForField =
                          v.key === "DATE"
                            ? Calendar
                            : v.key === "JURISDICTION"
                            ? MapPin
                            : v.key === "PARTY_A" || v.key === "PARTY_B"
                            ? UserIcon
                            : v.key === "POSITION"
                            ? Briefcase
                            : v.key === "SALARY"
                            ? Landmark
                            : v.key === "SERVICES"
                            ? FileText
                            : v.key === "PURPOSE"
                            ? Lightbulb
                            : FileText;
                        return (
                          <div key={v.key} className="space-y-1.5">
                            <Label className="text-xs flex items-center gap-1.5">
                              <IconForField className="h-3 w-3 text-muted-foreground" />
                              {v.label}
                              <span className="text-destructive">*</span>
                            </Label>
                            <Input
                              value={variables[v.key] || ""}
                              onChange={(e) =>
                                setVariables((prev) => ({
                                  ...prev,
                                  [v.key]: e.target.value,
                                }))
                              }
                              placeholder={v.placeholder}
                              type={v.type === "date" ? "date" : "text"}
                              className="glass-input h-9 text-sm"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </ScrollArea>
                  <Button
                    onClick={handleGenerate}
                    disabled={generating}
                    className="mt-3 w-full gradient-bg text-white"
                  >
                    {generating ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4 mr-2" />
                        Generate with AI
                      </>
                    )}
                  </Button>
                  {generated && (
                    <Button
                      variant="outline"
                      className="mt-2 w-full"
                      onClick={() => setGenerated(null)}
                    >
                      Reset & Edit Fields
                    </Button>
                  )}
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
