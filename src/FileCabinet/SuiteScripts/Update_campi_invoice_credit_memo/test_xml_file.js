/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 */
define(['N/log', 'N/file', './../MODULE/SS_MODULE_V4', 'N/render', 'N/xml', 'N/encode'],
    /**
     * @param {log} log
     */
    (log, file, ss_module, render, xml, encode) => {
        /**
         * Defines the Scheduled script trigger point.
         * @param {Object} scriptContext
         * @param {string} scriptContext.type - Script execution context. Use values from the scriptContext.InvocationType enum.
         * @since 2015.2
         */
        const execute = (scriptContext) => {
            var res = ss_module.ssResults('customsearch_hl_trasmissione_invoice', []);
            var idfile = res[0].find(oI => oI['label'] === "File").value[0].value
            log.debug('idfile', idfile);
            try {
                var xmlFile = file.load({
                    id: idfile
                });
                log.debug({
                    title: "idfile:<br>xmlFile:<br>xmlFile.fileType:",
                    details: idfile + "<br>" + xmlFile + "<br>" + xmlFile.fileType
                });
                if (xmlFile.fileType !== file.Type.XMLDOC) {
                    throw new Error('Il file caricato non è un file XML.');
                }
                const xmlContent = xmlFile.getContents();

                // Parse the XML content to find the <Attachment> tag
                const attachmentContent = parseAttachment(xmlContent);

                // Decode base64 to get the binary content of the PDF
                const binaryContent = encode.convert({
                    string: attachmentContent,
                    inputEncoding: encode.Encoding.BASE_64,
                    outputEncoding: encode.Encoding.BASE_64 // Keep as base64 for binary file saving
                });

                // Save the content as a PDF file in the file cabinet
                const pdfFile = file.create({
                    name: 'Extracted_Attachment_00009.pdf',
                    fileType: file.Type.PDF,
                    contents: binaryContent,
                    encoding: file.Encoding.BASE_64, // Specify base64 encoding for binary file
                    folder: 6030
                });

                const fileId = pdfFile.save();
                log.debug('PDF Saved', `File ID: ${fileId}`);

                // Load the saved file to update "Available Without Login" field
                // Settando questo flag consento a qualsiasi sistema esterno di avere accesso a questo particolare file senzaloggarsi a NetSuite
                const savedPdfFile = file.load({ id: fileId });
                savedPdfFile.isOnline = true; // Set Available Without Login
                savedPdfFile.save();
                log.debug('File Updated', `Available Without Login set for File ID: ${fileId}`);

            } catch (e) {
                log.debug('e', e);
            }
            // trasformo il file in pdf e salvo in una cartella del file cabinet
            /**
                 * Parse the XML content to extract the content inside <Attachment> tag
                 * @param {string} xmlContent - The XML content as a string
                 * @returns {string} - Base64 encoded content from the <Attachment> tag
                 */
            function parseAttachment(xmlContent) {
                const attachmentTag = '<Attachment>';
                const closeAttachmentTag = '</Attachment>';

                const startIndex = xmlContent.indexOf(attachmentTag) + attachmentTag.length;
                const endIndex = xmlContent.indexOf(closeAttachmentTag);

                return xmlContent.substring(startIndex, endIndex).trim();
            }

            /**
             * Decode a base64 encoded string to binary
             * @param {string} base64Str - Base64 encoded string
             * @returns {string} - Decoded binary content
             */
            function decodeBase64(base64Str) {
                return atob(base64Str); // `atob` decodes base64 to binary
            }
        };

        return {
            execute
        };
    });
