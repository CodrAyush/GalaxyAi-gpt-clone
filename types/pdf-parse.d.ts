declare module 'pdf-parse' {
  function pdfParse(buffer: Buffer): Promise<{
    numPages: number;
    info: any;
    metadata: any;
    text: string;
  }>;
  
  export default pdfParse;
}

