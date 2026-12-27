/**
 * Tiny stand-in used only when the build detects that no published content uses
 * <MermaidDiagram>. It keeps the large Mermaid bundle out of production output.
 */
const mermaidDisabled = {
  initialize(): void {},
  render(): Promise<{ svg: string }> {
    return Promise.reject(new Error("Mermaid is not included in this build."));
  },
};

export default mermaidDisabled;
