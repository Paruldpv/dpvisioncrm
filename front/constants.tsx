
import { Deal, Contact, DealStage } from './types';

export const STAGES: DealStage[] = ['Lead', 'Qualified', 'Proposal', 'Negotiation', 'Closed Won', 'Closed Lost', 'Not Interested'];

export const OUR_BUSINESS_DETAILS = {
  name: "DPVision Analytics (OPC) Private Limited",
  gstNumber: "27AAACD9876P1Z5",
  cin: "U62011PB2025OPC066492",
  address: "Eden Tower, D-231, opp. JUDICIAL COURTS, Phase 8B, Sector 91, SAS Nagar, Punjab 140307",
  email: "info@dpvisionanalytics.com",
  phone: "90566 61696",
  website: "dpvisionanalytics.tech"
};

export const INITIAL_DEALS: Deal[] = [
  { id: '1', title: 'Enterprise Cloud Migration', company: 'Global Tech Corp', value: 45000, stage: 'Negotiation', contactName: 'Sarah Jenkins', probability: 75, expectedClose: '2024-05-15', priority: 'High' },
  { id: '2', title: 'Custom CRM Implementation', company: 'Build-A-Brand', value: 12000, stage: 'Proposal', contactName: 'Mike Ross', probability: 50, expectedClose: '2024-06-01', priority: 'Medium' },
  { id: '3', title: 'Security Audit & Patching', company: 'SecureSystems', value: 8500, stage: 'Qualified', contactName: 'Elena Gilbert', probability: 30, expectedClose: '2024-04-20', priority: 'Low' },
];

export const INITIAL_CONTACTS: Contact[] = [
  { 
    id: 'c1', 
    name: 'Sarah Jenkins', 
    email: 'sarah@globaltech.com', 
    phone: '+15550123', 
    company: 'Global Tech Corp', 
    lastContacted: '2024-03-25', 
    leadSource: 'Direct', 
    status: 'Active',
    gstNumber: 'GST-US-778899',
    address: '4500 Skyline Blvd, Suite 200, Austin, TX',
    assignedTo: ''
  },
  { 
    id: 'c2', 
    name: 'Mike Ross', 
    email: 'm.ross@buildabrand.io', 
    phone: '+15550456', 
    company: 'Build-A-Brand', 
    lastContacted: '2024-03-22', 
    leadSource: 'Meta', 
    status: 'Active', 
    lastMessage: 'Interested in the new business plan!',
    gstNumber: 'GST-CA-112233',
    address: '12 Bay St, Toronto, ON, Canada',
    assignedTo: ''
  },
  { 
    id: 'c3', 
    name: 'Elena Gilbert', 
    email: 'elena@securesystems.com', 
    phone: '+15550789', 
    company: 'SecureSystems', 
    lastContacted: '2024-03-20', 
    leadSource: 'WhatsApp', 
    status: 'Pending', 
    lastMessage: 'Can we hop on a call today?',
    gstNumber: 'GST-UK-554433',
    address: '10 Downing St, London, UK',
    assignedTo: ''
  },
  { 
    id: 'c4', 
    name: 'David Chen', 
    email: 'd.chen@retailhub.com', 
    phone: '+15550111', 
    company: 'Retail Hub', 
    lastContacted: '2024-03-28', 
    leadSource: 'Meta', 
    status: 'Active', 
    lastMessage: 'Sent a DM about pricing.',
    gstNumber: 'GST-SG-990088',
    address: '8 Marina View, Singapore',
    assignedTo: ''
  },
];
