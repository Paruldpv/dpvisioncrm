// utils/documentGenerator.ts
import { Deal, DocType, Contact } from "../types";

/**
 * Generates a document string based on the type, deal, and client info.
 * @param docType The type of document to generate (Proposal, Invoice, Agreement)
 * @param deal The deal object
 * @param client The client contact (optional)
 * @returns The generated document as a string
 */
export async function generateDocument(
  docType: DocType,
  deal: Deal,
  client?: Contact,
): Promise<string> {
  // Placeholder implementation. Replace with your actual logic or AI integration.
  switch (docType) {
    case "Agreement":
      return `Service Agreement for ${deal.company} regarding ${deal.title}`;
    case "Invoice":
      return `Tax Invoice for ${deal.company} in respect of ${deal.title}`;
    case "Proposal":
    default:
      return `Proposal for ${deal.company} regarding ${deal.title}`;
  }
}
