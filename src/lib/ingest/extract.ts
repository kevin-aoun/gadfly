import { parseOffice } from "officeparser"
import type { OfficeParserAST, OfficeContentNode } from "officeparser"

/**
 * Recursively extract text from an OfficeParserAST content tree.
 */
function extractNodeText(node: OfficeContentNode): string {
  const parts: string[] = []

  if (node.text && !node.children?.length) {
    parts.push(node.text)
  }

  if (node.children) {
    for (const child of node.children) {
      parts.push(extractNodeText(child))
    }
  }

  return parts.filter(Boolean).join(" ")
}

function astToText(ast: OfficeParserAST): string {
  if (!ast.content?.length) return ""

  return ast.content
    .map((node) => extractNodeText(node))
    .filter(Boolean)
    .join("\n")
}

/**
 * Parse a file buffer and return plain text content.
 */
export async function extractText(buffer: Buffer): Promise<string> {
  const ast = await parseOffice(buffer)
  return astToText(ast).trim()
}
