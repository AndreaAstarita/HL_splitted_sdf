/**
* CLASS_RL.js
* @NApiVersion 2.1
*/
define(["N/log", "N/search", "N/record", "N/render", "N/file"], function (log, search, record, render, file) {
  function creaCSV(testata, dati, separatore) {
    var testataCSV = testata.join(separatore) + "\r\n";
    var riga = [];
    var corpo = [];

    for (ii = 0; ii < dati.length; ii++) {
      riga = [];
      for (t = 0; t < testata.length; t++) {
        // Individuo l'elemento dell'array a partire da un elemento dell'oggeto di cui fa parte
        var elem = dati[ii].find((i) => i.label === testata[t]);
        if (elem) {
          riga.push(elem.value);
        } else {
          riga.push("");
        }
      }
      riga = riga.join(separatore);
      corpo.push(riga);
      // FINE RIGA
    }
    var corpoCSV = corpo.join("\r\n");
    csv = testataCSV + corpoCSV;
    return csv;
  }
  /*

  ESEMPIO DI DATI DI INPUT:
  const testata = ["Nome", "Cognome", "Età"];
  const dati = [
    [
      { label: "Nome", value: "Mario" },
      { label: "Cognome", value: "Rossi" },
      { label: "Età", value: "30" }
    ],
    [
      { label: "Nome", value: "Anna" },
      { label: "Età", value: "25" }
    ]
  ];
  const separatore = ";"; // Puoi impostare il separatore desiderato, come ad esempio ";"

  // Salvo il file csv
            try {
                var csvFile = file.create({
                    name: 'Resume_Bills_Approved_' + (new Date().toLocaleDateString("en-US")) + '.csv',
                    fileType: file.Type.CSV,
                    contents: csvCompleto,
                    folder: module_xml_pdf.generateFolderFromPath('/SuiteScripts/GPI/Custom_Form_Bill/OUTPUT_FILES')
                });
                var fileCsvId = csvFile.save();
                log.debug({
                    title: "File ID CSV:",
                    details: fileCsvId
                });
            } catch (e) {
                log.error({
                    title: e.title,
                    details: e.message
                });
            }
  */
  // Regex per trovare i caratteri non validi nei nomi dei tag XML: FONDAMENTALE PER OTTENERE UN XML VALIDO
  // const invalidCharsRegex = /[^a-zA-Z0-9:_-]/g;

  function findFile(fileName, folder) {
    var fileSearchObj = search.create({
      type: "file",
      filters:
        [
          ["name", "is", fileName],
          "AND",
          ["folder", "is", folder],
        ],
      columns:
        [
          search.createColumn({
            name: "name",
            sort: search.Sort.ASC,
            label: "Name"
          }),
          search.createColumn({ name: "internalid", label: "Internal ID" })
        ]
    });
    var fileId;
    var searchResultCount = fileSearchObj.runPaged().count;
    log.debug("fileSearchObj result count", searchResultCount);
    if (searchResultCount >= 1) {
      fileSearchObj.run().each(function (result) {
        fileId = result.getValue({
          name: "internalid",
        });
        return false;
      });
    } else {
      return null;
    }
    return fileId;
  }

  // ------------------------------- Funzioni di autogenerazione delle cartelle:
  function findFolder(folderName, folderParentName) {
    var customFilters = [];
    customFilters.push(["name", "is", folderName]);
    customFilters.push("AND");
    customFilters.push([
      "parent",
      "anyof",
      folderParentName ? folderParentName : "@NONE@",
    ]);
    var folderSearchObj = search.create({
      type: "folder",
      filters: customFilters,
      columns: ["internalid"],
    });
    var searchResultCount = folderSearchObj.runPaged().count;
    var folderId;
    if (searchResultCount >= 1) {
      folderSearchObj.run().each(function (result) {
        folderId = result.getValue({
          name: "internalid",
        });
        return false;
      });
    } else {
      return null;
    }
    return folderId;
  }

  function createFolder(nameFolder, folderParentId) {
    var folderRecord = record.create({
      type: record.Type.FOLDER,
      isDynamic: true,
    });
    folderRecord.setValue({
      fieldId: "name",
      value: nameFolder,
    });
    if (folderParentId) {
      folderRecord.setValue({
        fieldId: "parent",
        value: folderParentId,
      });
    }
    var folderId = folderRecord.save({
      enableSourcing: true,
      ignoreMandatoryFields: true,
    });
    return folderId;
  }

  // Generazione di folder a partire dai Path: Serve per evitare di cambiare gli ID quando si passa da un ambiente all'altro.
  function generateFolderFromPath(path) {
    var folderHierarchy = path.split("/");
    var parentFolder = null;
    folderHierarchy.forEach(function (element) {
      if (element) {
        var folder = findFolder(element, parentFolder);
        if (!folder) {
          parentFolder = createFolder(element, parentFolder);
        } else {
          parentFolder = folder;
        }
      }
    });

    return parentFolder;
  }
  // --------------------------------- Fine funzioni autogenerazione cartelle --------------------------- //

  function createTableXML(classe, intestazione, valori) {
    var table = '<table class="' + classe + '"><thead><tr>';
    for (var i = 0; i < intestazione.length; i++) {
      table += "<th><strong>" + intestazione[i] + "</strong></th>";
    }
    table += "</tr></thead><tbody>";
    for (var i = 0; i < valori.length; i++) {
      table += "<tr>";
      for (var j = 0; j < valori[i].length; j++) {
        table += "<td>" + valori[i][j] + "</td>";
      }
      table += "</tr>";
    }
    table += "</tbody>" + "</table>";
    return table;
  }

  function generatePdfFileFromRawXml(xmlStr, fileName, folderPdf) {
    // var FOLDER esempio = 5398;
    var autoFolder = generateFolderFromPath(folderPdf); // definisco il nome della cartella nel file cabinet

    var pdfFile = render.xmlToPdf({
      xmlString: xmlStr,
    });

    pdfFile.folder = autoFolder; // Corrisponde alla cartella "Attachment to Receive"
    pdfFile.name = fileName;
    var fileId = pdfFile.save();
    log.debug("File ID...", fileId);
    return fileId;
  }

  function creaXML(arrElements) {
    var stringElements = arrElements.join(" ");
    /*
    for (var i = 0; i < arrElements.length; i++) {
        stringElements+= arrElements[i];
    }
    */
    // ESEMPI DI UTILIZZO DELLA FUNZIONE: 
    // CREO IL PDF:
    var templateCSS = file.load('../style.css').getContents();
    // Trasformo in stringa (altrimenti non funziona):
    templateCSS = templateCSS.toString();

    var xml =
      '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<!DOCTYPE pdf PUBLIC "-//big.faceless.org//report" "report-1.1.dtd">\n' +
      '<pdf lang="ru-RU" xml:lang="ru-RU">\n' +
      "<head>\n" +
      '<link rel="stylesheet" type="text/css" href=""/>\n' +
      "<style>" +
      templateCSS +
      "</style>" +
      "</head>\n" +
      '<body font-size="18">\n' +
      stringElements +
      "</body>\n" +
      "</pdf>";
    return xml;
  }

  function popolaAdvancedTemplate(templateId, arrayElementsHead, arrayElementsLines, folderPdf, nomeFileOutput) {
    log.debug("173", templateId);
    var advTemplate = file.load({
      id: templateId
    });
    log.debug("176");
    var renderer = render.create();
    log.debug("179", templateId);
    renderer.templateContent = advTemplate.getContents();
    log.debug("181", templateId);
    for (var i = 0; i < arrayElementsHead.length; i++) {
      // ESEMPIO DI AGGIUNTA CAMPO TESTATA:
      /*
      renderer.addCustomDataSource({
        format: render.DataSource.OBJECT,
        alias: "cedente",
        data: cedente
      });
      */
      renderer.addCustomDataSource({
        format: render.DataSource.OBJECT,
        alias: arrayElementsHead[i].alias,
        data: arrayElementsHead[i].obj
      });
      log.debug("196", renderer);
    }
    for (var j = 0; j < arrayElementsLines.length; j++) {
      /** 
      renderer.addCustomDataSource({
        format: render.DataSource.OBJECT,
        alias: "articoloRec",
        data: articoloRec
      }); 
      */

      renderer.addCustomDataSource({
        format: render.DataSource.OBJECT,
        alias: arrayElementsLines[j].alias,
        data: arrayElementsLines[j].obj
      });
    }
    log.debug("213", renderer);
    var contentXML = renderer.renderAsString();
    log.debug("215", contentXML);
    var fileObj = file.create({
      name: nomeFileOutput, // devo parametrizzarlo!!!
      fileType: file.Type.XMLDOC,
      contents: contentXML
    });
    log.debug("218", fileObj);
    var autoFolder = generateFolderFromPath(folderPdf); // definisco il nome della cartella nel file cabinet

    fileObj.folder = autoFolder;
    var fileIdTemplateXml = fileObj.save();

    return fileIdTemplateXml;

  } // Fine popola Advanced Template

  // Esempio campo testata:
  /*
  var pagamento ={
    mod_pagamento: xmlJsonParsed.mod_pagamento, 
    iban: xmlJsonParsed.iban,
    istituto: xmlJsonParsed.istituto,
    data_scadenza: xmlJsonParsed.data_scadenza,
    importo_pagamento: decimali(parseFloat(xmlJsonParsed.importo_pagamento, 2))
  } 
  */

  // Esempio assegnazione campi linea:
  /*
  var nItems = xmlJsonParsed.item__nssublist.length;
  var articoliArr = [];
  var art = {};
  for (var i = 0; i < nItems; i++) {
      art = {
        vendorcode: xmlJsonParsed.item__nssublist[i].vendorcode,
        description: xmlJsonParsed.item__nssublist[i].description,
        quantity__nsnumber: decimali(parseFloat(xmlJsonParsed.item__nssublist[i].quantity__nsnumber, 2)),
        rate__nsnumber: decimali(parseFloat(xmlJsonParsed.item__nssublist[i].rate__nsnumber, 2)),
        um: xmlJsonParsed.item__nssublist[i].um,
        taxrate: decimali(xmlJsonParsed.item__nssublist[i].taxrate),
        amount__nsnumber: decimali(parseFloat(xmlJsonParsed.item__nssublist[i].amount__nsnumber, 2))
      }       
      articoliArr.push(art);
  }
  var articoloRec = {articoli: articoliArr};
  */

  function creaPdfAdvancedTemplateDaRecord(recId, recType, templateId, folderPdf, nomeFileOutput) {
    var xmlTemplateFile = file.load(templateId);
    var renderer = render.create();
    renderer.templateContent = xmlTemplateFile.getContents();
    renderer.addRecord({
      templateName: 'record',
      record: record.load({
        type: recType,
        id: recId
      })
    });
    var poPdf = renderer.renderAsPdf();
    log.debug({
      title: "poPdf:",
      details: poPdf
    });

    // Salvo la versione pdf
    poPdf.folder = generateFolderFromPath(folderPdf);
    poPdf.name = nomeFileOutput;
    var pdfId = poPdf.save();
    log.debug({
      title: 'Ho creato il pdf:',
      details: pdfId
    });
  }

  return {
    creaXML: creaXML,
    generatePdfFileFromRawXml: generatePdfFileFromRawXml,
    createTableXML: createTableXML,
    popolaAdvancedTemplate: popolaAdvancedTemplate,
    creaPdfAdvancedTemplateDaRecord: creaPdfAdvancedTemplateDaRecord,
    generateFolderFromPath: generateFolderFromPath,
    findFile: findFile
  };
});


/**
 * Come usare la funzione popolaAdvancedTemplate:
 * var idFile = module_xml_pdf.popolaAdvancedTemplate(14118,
                    arrayElementsHead,
                    arrayElementsLines,
                    '/SuiteScripts/OUTPUT_FILES'
                );
  PARAMETRI DI INPUT:
  1. id del template che prendiamo come riferimento;
  2. array dei campi di testata suddiviso in n tabelle in base a come vogliamo distribuirle e a come è fatto il template
  3. array dei campi di linea che segue la medesima logica del campo precedente
  4. indirizzo del file cabinet dove andremo ad inserire il file risultante

  STRUTTURA DEI PARAMETRI DI INPUT:
   - arrayElementsHead: 
      var arrayElementsHead = [];
      // ciascun elemento è composto dall'alias e dall'oggetto vero e proprio
      arrayElementsHead.push({
          obj: {
              customer: customer,
              nOrder: nOrder,
              subsidiary: subsidiary
          },
          alias: 'record' // tag che deve corrispondere a quello del template (es: ${record.customer} oppure poteva essere anche ${ciccio.customer}, se alias fosse stato 'ciccio')
      });
   - arrayElementsLines:
      var arrayElementsLines = [];
      arrayElementsLines.push({
          obj: recItems, // oggetto contenente tutte le coppie chiave/valore dei campi che dobbiamo inserire nella tabella
          alias: 'record' // in questo caso l'alias è il tag del record type non quello della sublist
      });
 * ATTENZIONE!!!!!
      L'alias della testata deve essere DIVERSO dall'alias delle linee!!
      Se sono uguali, il programma prende come oggetto solo l'ultimo che legge, vale a dire quello delle linee.
      Di conseguenza il template non visualizzerà i campi di testata.
 */