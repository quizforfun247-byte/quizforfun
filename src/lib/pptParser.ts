import JSZip from "jszip";

export interface ParsedPresentation {
  fileName: string;
  slideCount: number;
  text: string;
}

/**
 * Extracts plain text slide-by-slide from a .pptx deck using JSZip,
 * or reads plain-text exports (.txt, .md, .csv, .json).
 */
export async function parsePresentationFile(file: File): Promise<ParsedPresentation> {
  const lowerName = file.name.toLowerCase();

  if (lowerName.endsWith(".ppt") && !lowerName.endsWith(".pptx")) {
    throw new Error(
      "Legacy binary .ppt files cannot be parsed directly in the browser. Please save the deck as .pptx (PowerPoint Open XML) and upload it again."
    );
  }

  if (lowerName.endsWith(".pptx")) {
    const buffer = await file.arrayBuffer();
    const zip = await JSZip.loadAsync(buffer);
    const slideEntries = Object.keys(zip.files)
      .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
      .sort((a, b) => {
        const na = Number(a.match(/slide(\d+)\.xml/i)?.[1] || 0);
        const nb = Number(b.match(/slide(\d+)\.xml/i)?.[1] || 0);
        return na - nb;
      });

    if (!slideEntries.length) {
      throw new Error("No readable slides were found inside this .pptx file.");
    }

    const parser = new DOMParser();
    const sections: string[] = [];

    for (const entryPath of slideEntries) {
      const slideNum = entryPath.match(/slide(\d+)\.xml/i)?.[1] || "?";
      const xmlText = await zip.files[entryPath].async("string");
      const doc = parser.parseFromString(xmlText, "application/xml");
      const textNodes = Array.from(doc.getElementsByTagName("a:t"));
      const fallbackNodes = textNodes.length
        ? textNodes
        : Array.from(doc.getElementsByTagNameNS("*", "t"));
      const joined = fallbackNodes
        .map((node) => (node.textContent || "").trim())
        .filter(Boolean)
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();

      // Also include speaker notes when available
      let notesText = "";
      const notePath = `ppt/notesSlides/notesSlide${slideNum}.xml`;
      if (zip.files[notePath]) {
        const nXml = await zip.files[notePath].async("string");
        const nDoc = parser.parseFromString(nXml, "application/xml");
        const nNodes = Array.from(nDoc.getElementsByTagName("a:t"));
        const nFallback = nNodes.length
          ? nNodes
          : Array.from(nDoc.getElementsByTagNameNS("*", "t"));
        notesText = nFallback
          .map((node) => (node.textContent || "").trim())
          .filter(Boolean)
          .join(" ")
          .replace(/\s+/g, " ")
          .trim();
      }

      if (joined || notesText) {
        sections.push(
          `[Slide ${slideNum}]\n${joined}${notesText ? `\nNotes: ${notesText}` : ""}`
        );
      }
    }

    const fullText = sections.join("\n\n").trim();
    if (fullText.length < 20) {
      throw new Error(
        "This .pptx appears to contain mostly images without embedded text. Please ensure the slides have selectable text."
      );
    }

    return {
      fileName: file.name,
      slideCount: slideEntries.length,
      text: fullText,
    };
  }

  if (
    lowerName.endsWith(".txt") ||
    lowerName.endsWith(".md") ||
    lowerName.endsWith(".csv") ||
    lowerName.endsWith(".json")
  ) {
    const raw = await file.text();
    const cleaned = raw.trim();
    if (cleaned.length < 20) {
      throw new Error("The uploaded text file does not contain enough content.");
    }
    return {
      fileName: file.name,
      slideCount: Math.max(1, cleaned.split(/\n{2,}/).length),
      text: cleaned,
    };
  }

  throw new Error(
    "Unsupported file format. Please upload a .pptx PowerPoint deck, or a .txt / .md / .csv quiz sheet."
  );
}
