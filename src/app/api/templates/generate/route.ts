import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { aiJSON } from "@/lib/ai";

const TEMPLATE_PROMPT = `You are LexAI, an expert legal document generator. Generate a complete, professional legal document based on the template and variables provided. Respond ONLY with valid JSON in this exact format:
{
  "content": "the full legal document text with proper formatting (use \\n\\n for paragraphs)",
  "summary": "1-2 sentence summary of the document",
  "keyClauses": [{ "title": "Clause Title", "description": "Brief description" }]
}`;

interface TemplateVariable {
  key: string;
  label: string;
  placeholder: string;
  type?: "text" | "date";
}

interface ServerTemplate {
  id: string;
  name: string;
  templateText: string;
  variables: TemplateVariable[];
}

// Server-side minimal template data (templateText is duplicated from the client
// view component so this route can remain a pure { templateId, variables } API).
const templatesData: Record<string, ServerTemplate> = {
  nda: {
    id: "nda",
    name: "Non-Disclosure Agreement",
    templateText: `NON-DISCLOSURE AGREEMENT\n\nThis Non-Disclosure Agreement ("Agreement") is entered into on {{DATE}}, by and between {{PARTY_A}} ("Disclosing Party") and {{PARTY_B}} ("Receiving Party").\n\n1. PURPOSE\nThe parties wish to explore a business opportunity relating to {{PURPOSE}} (the "Purpose"), and in connection therewith, the Disclosing Party may disclose certain confidential and proprietary information to the Receiving Party.\n\n2. DEFINITION OF CONFIDENTIAL INFORMATION\n"Confidential Information" means any and all non-public information disclosed by the Disclosing Party, whether in written, oral, electronic, or other form, including but not limited to business plans, financial information, customer lists, trade secrets, technical data, and know-how.\n\n3. OBLIGATIONS OF RECEIVING PARTY\nThe Receiving Party agrees to:\n(a) hold the Confidential Information in strict confidence;\n(b) not disclose, distribute, or otherwise make available any Confidential Information to any third party without prior written consent;\n(c) use the Confidential Information solely for the Purpose stated above;\n(d) protect the Confidential Information with at least the same degree of care it uses to protect its own confidential information, but no less than reasonable care.\n\n4. EXCLUSIONS\nConfidential Information does not include information that:\n(a) is or becomes publicly available through no fault of the Receiving Party;\n(b) was rightfully in the Receiving Party's possession prior to disclosure;\n(c) is independently developed without reference to the Confidential Information;\n(d) is rightfully received from a third party without breach of any obligation of confidentiality.\n\n5. TERM\nThe obligations under this Agreement shall survive for a period of three (3) years from the date of disclosure.\n\n6. GOVERNING LAW\nThis Agreement shall be governed by and construed in accordance with the laws of {{JURISDICTION}}.\n\n7. MISCELLANEOUS\nThis Agreement represents the entire understanding between the parties regarding the subject matter hereof and may only be amended in writing signed by both parties.\n\nIN WITNESS WHEREOF, the parties have executed this Agreement as of the date first written above.\n\n{{PARTY_A}}\nBy: ____________________\nName:\nTitle:\n\n{{PARTY_B}}\nBy: ____________________\nName:\nTitle:`,
    variables: [
      { key: "PARTY_A", label: "Disclosing Party", placeholder: "Acme Inc." },
      { key: "PARTY_B", label: "Receiving Party", placeholder: "Beta Corp." },
      { key: "DATE", label: "Effective Date", placeholder: "", type: "date" },
      { key: "JURISDICTION", label: "Jurisdiction", placeholder: "California, USA" },
      { key: "PURPOSE", label: "Purpose", placeholder: "Evaluating a potential partnership" },
    ],
  },
  employment: {
    id: "employment",
    name: "Employment Agreement",
    templateText: `EMPLOYMENT AGREEMENT\n\nThis Employment Agreement ("Agreement") is made and entered into on {{DATE}}, by and between {{PARTY_A}} ("Employer") and {{PARTY_B}} ("Employee").\n\n1. POSITION AND DUTIES\nEmployer hereby employs Employee in the position of {{POSITION}}. Employee shall perform such duties as are customary for the position and as may be assigned by Employer from time to time.\n\n2. COMPENSATION\nEmployer shall pay Employee an annual base salary of {{SALARY}}, payable in accordance with Employer's standard payroll practices, less applicable taxes and withholdings.\n\n3. WORKING HOURS\nEmployee's regular working hours shall be Monday through Friday, 9:00 AM to 5:00 PM, with one hour for lunch, unless otherwise agreed.\n\n4. BENEFITS\nEmployee shall be eligible to participate in Employer's standard benefit plans, including health insurance, paid time off, and retirement plans, subject to the terms of those plans.\n\n5. CONFIDENTIALITY\nEmployee acknowledges that during employment, they may have access to confidential information. Employee agrees to maintain the confidentiality of all such information during and after the term of employment.\n\n6. INTELLECTUAL PROPERTY\nAll inventions, discoveries, and works of authorship created by Employee within the scope of employment shall be the sole and exclusive property of Employer.\n\n7. TERMINATION\nEither party may terminate this Agreement with written notice of thirty (30) days. Employer may terminate this Agreement immediately for cause, including but not limited to misconduct, negligence, or breach of this Agreement.\n\n8. NON-COMPETE\nFor a period of twelve (12) months following termination, Employee shall not engage in any business that directly competes with Employer within {{JURISDICTION}}.\n\n9. GOVERNING LAW\nThis Agreement shall be governed by and construed in accordance with the laws of {{JURISDICTION}}.\n\nIN WITNESS WHEREOF, the parties have executed this Agreement as of the date first written above.\n\nEmployer: {{PARTY_A}}\nBy: ____________________\n\nEmployee: {{PARTY_B}}\nSignature: ____________________`,
    variables: [
      { key: "PARTY_A", label: "Employer", placeholder: "Acme Inc." },
      { key: "PARTY_B", label: "Employee Name", placeholder: "Jane Smith" },
      { key: "DATE", label: "Start Date", placeholder: "", type: "date" },
      { key: "JURISDICTION", label: "Jurisdiction", placeholder: "New York, USA" },
      { key: "POSITION", label: "Job Title", placeholder: "Senior Software Engineer" },
      { key: "SALARY", label: "Annual Salary", placeholder: "$120,000 USD" },
    ],
  },
  service: {
    id: "service",
    name: "Service Agreement",
    templateText: `SERVICE AGREEMENT\n\nThis Service Agreement ("Agreement") is entered into on {{DATE}}, by and between {{PARTY_A}} ("Client") and {{PARTY_B}} ("Provider").\n\n1. SERVICES\nProvider agrees to perform the following services for Client: {{SERVICES}} (the "Services").\n\n2. TERM\nThis Agreement shall commence on {{DATE}} and continue until the Services are complete, unless terminated earlier in accordance with this Agreement.\n\n3. COMPENSATION\nClient agrees to pay Provider a total fee of {{SALARY}} for the Services. Payment shall be made as follows: fifty percent (50%) upon execution of this Agreement and fifty percent (50%) upon completion of the Services.\n\n4. SCOPE OF WORK\nThe Services shall be performed in a professional and workmanlike manner, consistent with industry standards. Any changes to the scope of work shall be agreed upon in writing by both parties.\n\n5. CONFIDENTIALITY\nEach party agrees to keep confidential all proprietary information received from the other party during the term of this Agreement and for a period of two (2) years thereafter.\n\n6. INTELLECTUAL PROPERTY\nAll deliverables created by Provider in the course of providing the Services shall become the property of Client upon full payment.\n\n7. WARRANTIES\nProvider warrants that the Services will be performed in a competent and professional manner. Provider does not guarantee any specific results.\n\n8. LIMITATION OF LIABILITY\nNeither party shall be liable for indirect, incidental, or consequential damages arising out of this Agreement.\n\n9. TERMINATION\nEither party may terminate this Agreement with thirty (30) days written notice. Upon termination, Provider shall be compensated for Services rendered up to the date of termination.\n\n10. GOVERNING LAW\nThis Agreement shall be governed by the laws of {{JURISDICTION}}.\n\nIN WITNESS WHEREOF, the parties have executed this Agreement.\n\nClient: {{PARTY_A}}\nBy: ____________________\n\nProvider: {{PARTY_B}}\nBy: ____________________`,
    variables: [
      { key: "PARTY_A", label: "Client", placeholder: "Acme Inc." },
      { key: "PARTY_B", label: "Service Provider", placeholder: "Jane Doe LLC" },
      { key: "DATE", label: "Effective Date", placeholder: "", type: "date" },
      { key: "JURISDICTION", label: "Jurisdiction", placeholder: "Texas, USA" },
      { key: "SERVICES", label: "Services Description", placeholder: "Web development and maintenance" },
      { key: "SALARY", label: "Total Fee", placeholder: "$25,000 USD" },
    ],
  },
  lease: {
    id: "lease",
    name: "Lease Agreement",
    templateText: `LEASE AGREEMENT\n\nThis Lease Agreement ("Lease") is made on {{DATE}}, by and between {{PARTY_A}} ("Landlord") and {{PARTY_B}} ("Tenant").\n\n1. PREMISES\nLandlord hereby leases to Tenant the property located at {{POSITION}} (the "Premises").\n\n2. TERM\nThe term of this Lease shall be for twelve (12) months commencing on {{DATE}} and ending on the same date in the following year, unless otherwise extended or terminated as provided herein.\n\n3. RENT\nTenant agrees to pay Landlord monthly rent of {{SALARY}} due on the first day of each month. Rent shall be paid without demand and without any deduction or set-off.\n\n4. SECURITY DEPOSIT\nTenant shall pay a security deposit equal to one month's rent upon execution of this Lease. The security deposit shall be returned to Tenant within thirty (30) days of termination, less any deductions for damages or unpaid rent.\n\n5. USE OF PREMISES\nThe Premises shall be used solely as a private residence. Tenant shall not use the Premises for any unlawful purpose or in any way that creates a nuisance.\n\n6. MAINTENANCE AND REPAIRS\nTenant shall keep the Premises in clean and good condition. Tenant shall be responsible for damages caused by Tenant or Tenant's guests, excluding normal wear and tear.\n\n7. UTILITIES\nTenant shall be responsible for paying all utilities, including electricity, water, gas, internet, and trash collection, unless otherwise specified.\n\n8. PETS\nNo pets shall be kept on the Premises without the prior written consent of the Landlord.\n\n9. ENTRY BY LANDLORD\nLandlord may enter the Premises with twenty-four (24) hours' notice for inspection, repairs, or showing to prospective tenants.\n\n10. GOVERNING LAW\nThis Lease shall be governed by the laws of {{JURISDICTION}}.\n\nIN WITNESS WHEREOF, the parties have executed this Lease.\n\nLandlord: {{PARTY_A}}\nSignature: ____________________\n\nTenant: {{PARTY_B}}\nSignature: ____________________`,
    variables: [
      { key: "PARTY_A", label: "Landlord", placeholder: "Property Owner LLC" },
      { key: "PARTY_B", label: "Tenant", placeholder: "John Doe" },
      { key: "DATE", label: "Lease Start Date", placeholder: "", type: "date" },
      { key: "JURISDICTION", label: "Jurisdiction", placeholder: "Florida, USA" },
      { key: "POSITION", label: "Property Address", placeholder: "123 Main St, Apt 4B, Miami, FL" },
      { key: "SALARY", label: "Monthly Rent", placeholder: "$2,500 USD" },
    ],
  },
  partnership: {
    id: "partnership",
    name: "Partnership Agreement",
    templateText: `PARTNERSHIP AGREEMENT\n\nThis Partnership Agreement is made on {{DATE}}, by and between {{PARTY_A}} and {{PARTY_B}} (collectively, the "Partners").\n\n1. PARTNERSHIP NAME\nThe Partners hereby form a partnership under the name of {{POSITION}} (the "Partnership").\n\n2. PURPOSE\nThe purpose of the Partnership is to engage in the business of {{PURPOSE}} and any other lawful business activities agreed upon by the Partners.\n\n3. CAPITAL CONTRIBUTIONS\nEach Partner shall contribute equal capital to the Partnership as agreed upon in writing. Additional contributions may be required by mutual agreement.\n\n4. PROFIT AND LOSS SHARING\nProfits and losses of the Partnership shall be shared equally between the Partners, unless otherwise agreed in writing.\n\n5. MANAGEMENT AND DUTIES\nBoth Partners shall have equal rights in the management of the Partnership. Each Partner shall devote such time and effort as is reasonably necessary for the conduct of the Partnership business.\n\n6. BANKING\nAll Partnership funds shall be deposited in a bank account in the name of the Partnership. Withdrawals shall require the signatures of both Partners.\n\n7. BOOKS AND RECORDS\nComplete and accurate books shall be maintained at the principal office of the Partnership and shall be available for inspection by either Partner at all times.\n\n8. WITHDRAWAL OF PARTNER\nA Partner may withdraw from the Partnership upon sixty (60) days written notice. The withdrawing Partner shall be entitled to the value of their capital account as of the date of withdrawal.\n\n9. DISSOLUTION\nUpon dissolution, the Partnership assets shall be liquidated, debts paid, and remaining assets distributed equally between the Partners.\n\n10. GOVERNING LAW\nThis Agreement shall be governed by the laws of {{JURISDICTION}}.\n\nIN WITNESS WHEREOF, the Partners have executed this Agreement.\n\nPartner 1: {{PARTY_A}}\nSignature: ____________________\n\nPartner 2: {{PARTY_B}}\nSignature: ____________________`,
    variables: [
      { key: "PARTY_A", label: "Partner 1", placeholder: "Alex Johnson" },
      { key: "PARTY_B", label: "Partner 2", placeholder: "Sam Williams" },
      { key: "DATE", label: "Effective Date", placeholder: "", type: "date" },
      { key: "JURISDICTION", label: "Jurisdiction", placeholder: "Delaware, USA" },
      { key: "POSITION", label: "Business Name", placeholder: "JS Ventures LLC" },
      { key: "PURPOSE", label: "Business Purpose", placeholder: "Real estate investment" },
    ],
  },
  freelance: {
    id: "freelance",
    name: "Freelance Contract",
    templateText: `FREELANCE CONTRACT\n\nThis Freelance Contract ("Contract") is entered into on {{DATE}}, by and between {{PARTY_A}} ("Client") and {{PARTY_B}} ("Freelancer").\n\n1. SERVICES\nFreelancer agrees to provide the following services to Client: {{SERVICES}} (the "Services").\n\n2. COMPENSATION\nClient agrees to pay Freelancer a total fee of {{SALARY}} for the Services, payable as follows:\n(a) 50% upon signing of this Contract;\n(b) 50% upon final delivery and acceptance of the Services.\n\n3. TIMELINE\nFreelancer shall deliver the Services within a reasonable timeframe agreed upon by both parties. Any delays due to Client feedback or change requests shall extend the delivery timeline accordingly.\n\n4. REVISIONS\nThe fee includes up to two (2) rounds of revisions. Additional revisions shall be billed at an hourly rate to be agreed upon.\n\n5. INDEPENDENT CONTRACTOR\nFreelancer is an independent contractor and not an employee of Client. Freelancer is responsible for their own taxes, insurance, and benefits.\n\n6. INTELLECTUAL PROPERTY\nUpon receipt of full payment, all intellectual property rights in the deliverables shall transfer to Client. Freelancer retains the right to display the work in their portfolio.\n\n7. CONFIDENTIALITY\nBoth parties agree to keep confidential any proprietary information shared during the course of this engagement.\n\n8. TERMINATION\nEither party may terminate this Contract with seven (7) days written notice. Upon termination, Freelancer shall be paid for work completed up to the termination date.\n\n9. GOVERNING LAW\nThis Contract shall be governed by the laws of {{JURISDICTION}}.\n\nIN WITNESS WHEREOF, the parties have executed this Contract.\n\nClient: {{PARTY_A}}\nSignature: ____________________\n\nFreelancer: {{PARTY_B}}\nSignature: ____________________`,
    variables: [
      { key: "PARTY_A", label: "Client", placeholder: "StartupCo" },
      { key: "PARTY_B", label: "Freelancer", placeholder: "Maria Garcia" },
      { key: "DATE", label: "Start Date", placeholder: "", type: "date" },
      { key: "JURISDICTION", label: "Jurisdiction", placeholder: "California, USA" },
      { key: "SERVICES", label: "Project Description", placeholder: "Brand identity and logo design" },
      { key: "SALARY", label: "Project Fee", placeholder: "$5,000 USD" },
    ],
  },
  sales: {
    id: "sales",
    name: "Sales Contract",
    templateText: `SALES CONTRACT\n\nThis Sales Contract ("Contract") is made on {{DATE}}, by and between {{PARTY_A}} ("Seller") and {{PARTY_B}} ("Buyer").\n\n1. GOODS\nSeller agrees to sell and Buyer agrees to purchase the following goods: {{SERVICES}} (the "Goods").\n\n2. PRICE\nThe total purchase price for the Goods shall be {{SALARY}}, payable in accordance with the terms set forth herein.\n\n3. PAYMENT TERMS\nBuyer shall pay fifty percent (50%) of the total price as a deposit upon execution of this Contract, and the remaining fifty percent (50%) upon delivery of the Goods.\n\n4. DELIVERY\nSeller shall deliver the Goods to Buyer within thirty (30) days of receiving the deposit, unless otherwise agreed. Delivery shall be made to the address specified by Buyer.\n\n5. INSPECTION AND ACCEPTANCE\nBuyer shall inspect the Goods within five (5) business days of delivery. Any defects or discrepancies must be reported to Seller in writing within that period.\n\n6. WARRANTY\nSeller warrants that the Goods shall be free from defects in materials and workmanship for a period of twelve (12) months from the date of delivery.\n\n7. TITLE AND RISK OF LOSS\nTitle and risk of loss shall pass to Buyer upon delivery of the Goods to the designated delivery address.\n\n8. LIMITATION OF LIABILITY\nSeller's liability under this Contract shall not exceed the purchase price of the Goods. Seller shall not be liable for indirect or consequential damages.\n\n9. GOVERNING LAW\nThis Contract shall be governed by the laws of {{JURISDICTION}}.\n\nIN WITNESS WHEREOF, the parties have executed this Contract.\n\nSeller: {{PARTY_A}}\nBy: ____________________\n\nBuyer: {{PARTY_B}}\nBy: ____________________`,
    variables: [
      { key: "PARTY_A", label: "Seller", placeholder: "Manufacturing Co." },
      { key: "PARTY_B", label: "Buyer", placeholder: "Retail Store Inc." },
      { key: "DATE", label: "Date of Agreement", placeholder: "", type: "date" },
      { key: "JURISDICTION", label: "Jurisdiction", placeholder: "Illinois, USA" },
      { key: "SERVICES", label: "Goods Description", placeholder: "1,000 units of Widget X-200" },
      { key: "SALARY", label: "Total Price", placeholder: "$50,000 USD" },
    ],
  },
  loan: {
    id: "loan",
    name: "Loan Agreement",
    templateText: `LOAN AGREEMENT\n\nThis Loan Agreement ("Agreement") is made on {{DATE}}, by and between {{PARTY_A}} ("Lender") and {{PARTY_B}} ("Borrower").\n\n1. LOAN AMOUNT\nLender agrees to lend Borrower the principal amount of {{SALARY}} (the "Loan").\n\n2. PURPOSE\nThe Loan shall be used by Borrower for the following purpose: {{PURPOSE}}.\n\n3. INTEREST\nThe Loan shall accrue interest at the rate of eight percent (8%) per annum, computed on the outstanding principal balance.\n\n4. REPAYMENT\nBorrower shall repay the Loan in equal monthly installments of principal and interest over a period of thirty-six (36) months, commencing on the first day of the month following the date of this Agreement.\n\n5. PREPAYMENT\nBorrower may prepay the Loan in whole or in part at any time without penalty.\n\n6. DEFAULT\nBorrower shall be in default of this Agreement if any payment is not made within ten (10) days of its due date, or if Borrower breaches any other provision of this Agreement.\n\n7. REMEDIES\nUpon default, Lender may declare the entire outstanding balance immediately due and payable, and may pursue any other remedies available at law or in equity.\n\n8. GOVERNING LAW\nThis Agreement shall be governed by the laws of {{JURISDICTION}}.\n\nIN WITNESS WHEREOF, the parties have executed this Agreement.\n\nLender: {{PARTY_A}}\nSignature: ____________________\n\nBorrower: {{PARTY_B}}\nSignature: ____________________`,
    variables: [
      { key: "PARTY_A", label: "Lender", placeholder: "Capital Fund LLC" },
      { key: "PARTY_B", label: "Borrower", placeholder: "John Doe" },
      { key: "DATE", label: "Date of Agreement", placeholder: "", type: "date" },
      { key: "JURISDICTION", label: "Jurisdiction", placeholder: "New York, USA" },
      { key: "SALARY", label: "Loan Amount", placeholder: "$50,000 USD" },
      { key: "PURPOSE", label: "Loan Purpose", placeholder: "Small business expansion" },
    ],
  },
  "ip-assignment": {
    id: "ip-assignment",
    name: "IP Assignment Agreement",
    templateText: `INTELLECTUAL PROPERTY ASSIGNMENT AGREEMENT\n\nThis Intellectual Property Assignment Agreement ("Agreement") is made on {{DATE}}, by and between {{PARTY_A}} ("Assignor") and {{PARTY_B}} ("Assignee").\n\n1. ASSIGNMENT\nAssignor hereby irrevocably assigns, transfers, and conveys to Assignee all right, title, and interest in and to the following intellectual property: {{SERVICES}} (the "IP").\n\n2. CONSIDERATION\nIn consideration for the assignment of the IP, Assignee shall pay Assignor the sum of {{SALARY}}.\n\n3. SCOPE OF ASSIGNMENT\nThe assignment includes all copyrights, trademarks, patents, trade secrets, and any other intellectual property rights, together with the right to apply for the same in any jurisdiction worldwide.\n\n4. WARRANTIES\nAssignor warrants that:\n(a) Assignor is the sole owner of the IP;\n(b) the IP is free of any liens, claims, or encumbrances;\n(c) the IP does not infringe upon the rights of any third party;\n(d) Assignor has the full right and authority to assign the IP.\n\n5. FURTHER ASSURANCES\nAssignor agrees to execute any additional documents and take any actions reasonably requested by Assignee to perfect or enforce Assignee's rights in the IP.\n\n6. GOVERNING LAW\nThis Agreement shall be governed by the laws of {{JURISDICTION}}.\n\nIN WITNESS WHEREOF, the parties have executed this Agreement.\n\nAssignor: {{PARTY_A}}\nSignature: ____________________\n\nAssignee: {{PARTY_B}}\nBy: ____________________`,
    variables: [
      { key: "PARTY_A", label: "Assignor (Creator)", placeholder: "Jane Smith" },
      { key: "PARTY_B", label: "Assignee (Company)", placeholder: "TechCorp Inc." },
      { key: "DATE", label: "Effective Date", placeholder: "", type: "date" },
      { key: "JURISDICTION", label: "Jurisdiction", placeholder: "California, USA" },
      { key: "SERVICES", label: "IP Description", placeholder: "Software source code and related documentation" },
      { key: "SALARY", label: "Consideration", placeholder: "$10,000 USD" },
    ],
  },
  mou: {
    id: "mou",
    name: "Memorandum of Understanding",
    templateText: `MEMORANDUM OF UNDERSTANDING\n\nThis Memorandum of Understanding ("MOU") is made on {{DATE}}, by and between {{PARTY_A}} and {{PARTY_B}} (each a "Party" and together, the "Parties").\n\n1. PURPOSE\nThe purpose of this MOU is to outline the mutual intentions of the Parties to collaborate on {{PURPOSE}} (the "Collaboration").\n\n2. SCOPE OF COLLABORATION\nThe Parties intend to work together on activities including, but not limited to:\n(a) joint research and development;\n(b) sharing of resources and expertise;\n(c) co-publication of research findings;\n(d) exchange of personnel as mutually agreed.\n\n3. ROLES AND RESPONSIBILITIES\nEach Party shall designate a primary contact person responsible for coordinating the Collaboration. The specific roles and responsibilities of each Party shall be defined in subsequent formal agreements.\n\n4. TERM\nThis MOU shall be effective as of {{DATE}} and shall remain in effect for a period of two (2) years, unless extended by mutual written agreement.\n\n5. CONFIDENTIALITY\nEach Party agrees to maintain the confidentiality of any proprietary information shared by the other Party in connection with this Collaboration.\n\n6. NON-BINDING NATURE\nThis MOU is a statement of intent only and does not create any legally binding obligations on either Party, except for the confidentiality provisions herein. Any binding commitments shall be set forth in a separate formal agreement.\n\n7. GOVERNING LAW\nThis MOU shall be governed by the laws of {{JURISDICTION}}.\n\nIN WITNESS WHEREOF, the Parties have executed this MOU.\n\nParty A: {{PARTY_A}}\nBy: ____________________\n\nParty B: {{PARTY_B}}\nBy: ____________________`,
    variables: [
      { key: "PARTY_A", label: "Party A", placeholder: "University of Tech" },
      { key: "PARTY_B", label: "Party B", placeholder: "Research Labs Inc." },
      { key: "DATE", label: "Effective Date", placeholder: "", type: "date" },
      { key: "JURISDICTION", label: "Jurisdiction", placeholder: "Massachusetts, USA" },
      { key: "PURPOSE", label: "Collaboration Purpose", placeholder: "Joint research on AI applications" },
    ],
  },
  consulting: {
    id: "consulting",
    name: "Consulting Agreement",
    templateText: `CONSULTING AGREEMENT\n\nThis Consulting Agreement ("Agreement") is made on {{DATE}}, by and between {{PARTY_A}} ("Client") and {{PARTY_B}} ("Consultant").\n\n1. SERVICES\nConsultant agrees to provide the following consulting services to Client: {{SERVICES}} (the "Services").\n\n2. TERM\nThis Agreement shall commence on {{DATE}} and continue for a period of six (6) months, unless terminated earlier as provided herein.\n\n3. COMPENSATION\nClient shall pay Consultant for the Services at the rate of {{SALARY}}. Consultant shall submit monthly invoices detailing the hours worked and services performed.\n\n4. EXPENSES\nClient shall reimburse Consultant for reasonable out-of-pocket expenses incurred in connection with the Services, provided such expenses are pre-approved by Client.\n\n5. INDEPENDENT CONTRACTOR\nConsultant is an independent contractor and not an employee of Client. Consultant is responsible for their own taxes and benefits.\n\n6. CONFIDENTIALITY\nConsultant agrees to keep confidential all proprietary information of Client obtained during the engagement and shall not disclose such information to any third party.\n\n7. INTELLECTUAL PROPERTY\nAll work product created by Consultant in the course of providing the Services shall be the property of Client upon full payment.\n\n8. TERMINATION\nEither party may terminate this Agreement with thirty (30) days written notice. Upon termination, Consultant shall be paid for services rendered up to the date of termination.\n\n9. GOVERNING LAW\nThis Agreement shall be governed by the laws of {{JURISDICTION}}.\n\nIN WITNESS WHEREOF, the parties have executed this Agreement.\n\nClient: {{PARTY_A}}\nBy: ____________________\n\nConsultant: {{PARTY_B}}\nBy: ____________________`,
    variables: [
      { key: "PARTY_A", label: "Client", placeholder: "Enterprise Corp" },
      { key: "PARTY_B", label: "Consultant", placeholder: "Strategic Advisory LLC" },
      { key: "DATE", label: "Effective Date", placeholder: "", type: "date" },
      { key: "JURISDICTION", label: "Jurisdiction", placeholder: "Washington, USA" },
      { key: "SERVICES", label: "Consulting Services", placeholder: "Market entry strategy consulting" },
      { key: "SALARY", label: "Hourly Rate / Fee", placeholder: "$250/hour USD" },
    ],
  },
  vendor: {
    id: "vendor",
    name: "Vendor Agreement",
    templateText: `VENDOR AGREEMENT\n\nThis Vendor Agreement ("Agreement") is entered into on {{DATE}}, by and between {{PARTY_A}} ("Company") and {{PARTY_B}} ("Vendor").\n\n1. SCOPE\nVendor agrees to supply Company with the following goods/services: {{SERVICES}} (the "Products").\n\n2. TERM\nThis Agreement shall commence on {{DATE}} and remain in effect for one (1) year, renewable upon mutual agreement.\n\n3. PRICING AND PAYMENT\nPricing for Products shall be as agreed in individual purchase orders. Company estimates an annual spend of {{SALARY}}. Vendor shall invoice Company monthly, and payment shall be due within thirty (30) days of receipt of invoice.\n\n4. DELIVERY\nVendor shall deliver Products in accordance with the delivery schedule specified in each purchase order. Late deliveries may subject Vendor to penalties as outlined in the purchase order.\n\n5. QUALITY STANDARDS\nAll Products shall conform to the specifications agreed upon and shall be free from defects. Vendor shall replace any defective Products at no additional cost.\n\n6. WARRANTIES\nVendor warrants that the Products shall be fit for their intended purpose and shall conform to applicable industry standards.\n\n7. INDEMNIFICATION\nVendor agrees to indemnify and hold harmless Company from any claims, damages, or liabilities arising out of Vendor's Products or breach of this Agreement.\n\n8. CONFIDENTIALITY\nBoth parties agree to keep confidential any proprietary information shared during the course of this Agreement.\n\n9. TERMINATION\nEither party may terminate this Agreement with sixty (60) days written notice. Upon termination, Vendor shall complete any pending orders.\n\n10. GOVERNING LAW\nThis Agreement shall be governed by the laws of {{JURISDICTION}}.\n\nIN WITNESS WHEREOF, the parties have executed this Agreement.\n\nCompany: {{PARTY_A}}\nBy: ____________________\n\nVendor: {{PARTY_B}}\nBy: ____________________`,
    variables: [
      { key: "PARTY_A", label: "Company", placeholder: "Acme Inc." },
      { key: "PARTY_B", label: "Vendor", placeholder: "Supply Co. LLC" },
      { key: "DATE", label: "Effective Date", placeholder: "", type: "date" },
      { key: "JURISDICTION", label: "Jurisdiction", placeholder: "Texas, USA" },
      { key: "SERVICES", label: "Goods/Services", placeholder: "Office supplies and equipment" },
      { key: "SALARY", label: "Estimated Annual Spend", placeholder: "$100,000 USD" },
    ],
  },
};

interface GeneratedDoc {
  content: string;
  summary: string;
  keyClauses: { title: string; description: string }[];
}

// Simple in-memory cache keyed by templateId + serialized variables
const generationCache = new Map<string, GeneratedDoc>();

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { templateId, variables } = body as {
      templateId?: string;
      variables?: Record<string, string>;
    };

    if (!templateId || typeof templateId !== "string") {
      return NextResponse.json(
        { error: "templateId is required" },
        { status: 400 }
      );
    }

    if (!variables || typeof variables !== "object") {
      return NextResponse.json(
        { error: "variables object is required" },
        { status: 400 }
      );
    }

    const template = templatesData[templateId];
    if (!template) {
      return NextResponse.json(
        { error: "Template not found" },
        { status: 404 }
      );
    }

    // Validate that all required variables are provided
    const missing: string[] = [];
    for (const v of template.variables) {
      const val = variables[v.key];
      if (!val || !String(val).trim()) {
        missing.push(v.label);
      }
    }
    if (missing.length > 0) {
      return NextResponse.json(
        { error: `Missing required fields: ${missing.join(", ")}` },
        { status: 400 }
      );
    }

    // Build cache key
    const cacheKey = `${templateId}:${JSON.stringify(variables)}`;
    const cached = generationCache.get(cacheKey);
    if (cached) {
      await db.historyItem.create({
        data: {
          userId: user.id,
          action: "template_generate",
          title: `Generated: ${template.name}`,
          meta: JSON.stringify({ templateId, variables, cached: true }),
        },
      });
      return NextResponse.json({ document: cached });
    }

    // Build user prompt with template + variables
    const variablesDescription = template.variables
      .map((v) => `- ${v.label} ({{${v.key}}}): ${variables[v.key]}`)
      .join("\n");

    const userPrompt = `Generate a complete, professional legal document based on the following template and variables.

TEMPLATE NAME: ${template.name}

VARIABLES:
${variablesDescription}

TEMPLATE TEXT (use this as the base structure — fill in the placeholders with the variables AND enhance the legal language, clauses, and formatting to make it a polished, professional document. You may add standard legal clauses such as severability, entire agreement, notices, counterparts, etc., where appropriate):

${template.templateText}

Return the full enhanced document content, a brief summary, and 3-6 key clauses with their titles and descriptions.`;

    const result = await aiJSON<GeneratedDoc>(TEMPLATE_PROMPT, userPrompt);

    // Validate and normalize
    const document: GeneratedDoc = {
      content:
        typeof result.content === "string" && result.content.trim()
          ? result.content
          : template.templateText,
      summary:
        typeof result.summary === "string" && result.summary.trim()
          ? result.summary
          : `A customized ${template.name.toLowerCase()}.`,
      keyClauses: Array.isArray(result.keyClauses)
        ? result.keyClauses
            .filter(
              (c) =>
                c &&
                typeof c.title === "string" &&
                typeof c.description === "string"
            )
            .slice(0, 8)
            .map((c) => ({
              title: String(c.title),
              description: String(c.description),
            }))
        : [],
    };

    // Cache
    generationCache.set(cacheKey, document);

    // Log to history
    await db.historyItem.create({
      data: {
        userId: user.id,
        action: "template_generate",
        title: `Generated: ${template.name}`,
        meta: JSON.stringify({ templateId, variables }),
      },
    });

    return NextResponse.json({ document });
  } catch (error) {
    console.error("Template generation error:", error);
    return NextResponse.json(
      { error: "Failed to generate document. Please try again." },
      { status: 500 }
    );
  }
}
