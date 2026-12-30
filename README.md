# DSA- Project

## Text revision workflow

1. **Enter the text.** Paste English text into the editor. Choose **Natural** to simplify wording and trim common openings, or **Light** to limit edits to longer phrases. Select **Revise text**.
2. **Split the text into sentences and words.** The editor stores sentences and tokens in arrays. Each token keeps its original spelling and position alongside a normalized form for matching.
3. **Find repeated patterns.** Hash maps count repeated words, three-word phrases, and sentence openings. A rule-based part-of-speech tagger identifies similar sentence structures. A graph connects sentences that share content words.
4. **Find possible edits.** The engine searches a trie for phrases it can simplify. It checks the surrounding words, punctuation, and sentence position before suggesting a replacement.
5. **Choose and apply edits.** A priority queue built with a max heap gives longer matches higher priority. The engine skips overlapping edits and applies the selected changes from right to left so earlier text positions stay valid.
6. **Check the revision.** The engine keeps the original sentence if an edit changes tracked numbers or qualifiers, adds grammar warnings, or leaves too little word overlap in a longer sentence. These checks can miss changes in meaning.
7. **Compare the drafts.** The editor estimates reading ease and uses cosine similarity to measure word overlap. Dynamic programming calculates the word-level Levenshtein distance, which counts insertions, deletions, and substitutions.
8. **Review and export.** Compare the drafts side by side. Uncheck any edit that changes the intended meaning or tone. Copy the revision, save it as a text file, or export a JSON report. If you ran external detector checks, you can enter the before-and-after scores manually before exporting.



