/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
define(['N/https', 'N/log', 'N/search', 'N/record', 'N/error', 'N/file'],
    /**
 * @param{https} https
 * @param{log} log
 * @param{search} search
 */
    (https, log, search, record, ERR, file) => {
        /**
         * Defines the function that is executed when a GET request is sent to a RESTlet.
         * @param {Object} requestParams - Parameters from HTTP request URL; parameters passed as an Object (for all supported
         *     content types)
         * @returns {string | Object} HTTP response body; returns a string when request Content-Type is 'text/plain'; returns an
         *     Object when request Content-Type is 'application/json' or 'application/xml'
         * @since 2015.2
         */





        /**
         * Defines the function that is executed when a POST request is sent to a RESTlet.
         * @param {string | Object} requestBody - The HTTP request body; request body is passed as a string when request
         *     Content-Type is 'text/plain' or parsed into an Object when request Content-Type is 'application/json' (in which case
         *     the body must be a valid JSON)
         * @returns {string | Object} HTTP response body; returns a string when request Content-Type is 'text/plain'; returns an
         *     Object when request Content-Type is 'application/json' or 'application/xml'
         * @since 2015.2
         */
        function manageError(etichetta, jsonPayload, payload_log) {
            var errorState = false
            if (!(etichetta in jsonPayload)) {
                errorState = true;
            }
            else {
                if (jsonPayload[etichetta] == "") {
                    errorState = true;
                }
            }
            if (errorState) {
                log.error("Non è presente o non è valorato " + etichetta + " id nel payload", jsonPayload);
                var data = {}
                data["externalid"] = "";
                data["internalid"] = "";
                data["error"] = {
                    "titolo": "Non è presente o non è valorato " + etichetta + " id nel payload",
                    "descrizione": jsonPayload
                }

                payload_log["custrecord_xxns_errore_titolo_journal"] = data["error"]["titolo"]
                payload_log["custrecord_xxns_errore_descr_journal"] = JSON.stringify(data["error"]["descrizione"])

                //LOG Manage
                var logRecord = record.create({
                    type: "customrecord_hl_journalentry_log",
                    isDynamic: true,
                })

                for (const [key, value] of Object.entries(payload_log)) {
                    logRecord.setValue({
                        fieldId: key,
                        value: value
                    })
                }
                var logId = logRecord.save();

                var resp = ERR.create({
                    name: 400,
                    message: data["error"]["titolo"],
                    notifyOff: true
                })
                throw resp.cause
            }
        }

        function raiseError(journal, payload_log, errorString) {
            var responseError = []
            log.error(errorString);
            var data = {}
            data["externalid"] = "";
            data["internalid"] = "";
            data["error"] = {
                "titolo": errorString,
                "descrizione": journal
            }
            responseError.push(data)

            payload_log["custrecord_xxns_errore_titolo_journal"] = data["error"]["titolo"]
            payload_log["custrecord_xxns_errore_descr_journal"] = JSON.stringify(data["error"]["descrizione"])

            //LOG Manage
            var logRecord = record.create({
                type: "customrecord_hl_journalentry_log",
                isDynamic: true,
            })

            for (const [key, value] of Object.entries(payload_log)) {
                logRecord.setValue({
                    fieldId: key,
                    value: value
                })
            }
            var logId = logRecord.save();
            log.error("payload_log", payload_log)
            return JSON.stringify(responseError)
        }

        function findInternalIdByExternalId(recordType, externalId) {
            try {
                const s = search.create({
                    type: recordType,
                    filters: [
                        ['externalid', 'is', externalId]
                    ],
                    // non servono colonne: result.id è l'internalId
                    columns: []
                });

                const results = s.run().getRange({ start: 0, end: 1 });
                if (results && results.length > 0) {
                    // result.id è l’internalId del record
                    return Number(results[0].id);
                }
                return null;
            } catch (e) {
                log.error({ title: 'findInternalIdByExternalId error', details: e });
                return null;
            }
        }

        // helper: zero-pad
        const pad = n => (n < 10 ? '0' + n : '' + n);

        // helper: timestamp DDMMYYHHMISS
        function buildTimestamp() {
            const d = new Date();
            const dd = pad(d.getDate());
            const mm = pad(d.getMonth() + 1);
            const yy = pad(d.getFullYear() % 100);
            const HH = pad(d.getHours());
            const MI = pad(d.getMinutes());
            const SS = pad(d.getSeconds());
            return `${dd}${mm}${yy}${HH}${MI}${SS}`;
        }


        const post = (requestBody) => {

            //accettare anche l'update

            var response = []

            log.debug("requestBody", requestBody);
            var payload_log = {
                "custrecord_xxns_payload_journal": JSON.stringify(requestBody),
            }

            responseError = manageError("externalid", requestBody, payload_log)

            var externalId = requestBody["externalid"]
            payload_log["custrecord_xxns_externalid_journal"] = externalId;

            const intId = findInternalIdByExternalId("journalentry", externalId)

            try {


                //Inserire controlli

                let objRecord;
                let update = false;
                //Inserire controlli
                if (intId != null) {

                    objRecord = record.load({
                        type: 'journalentry',
                        id: intId,
                        isDynamic: true
                    });
                    update = true;
                }
                else {

                    objRecord = record.create({
                        type: 'journalentry',
                        isDynamic: true
                    });
                }

                var campiLineaNonGestiti = ["line"]
                var campiTestataNonGestiti = ["internalid"]

                for (const [key, value] of Object.entries(requestBody)) {

                    if (campiTestataNonGestiti.includes(key)) {
                        continue
                    }

                    if ((typeof value) == "object" && (value != null)) {



                        if (update == true) {
                            var updateLineMap = {}
                            const lineCount = Number(objRecord.getLineCount({ sublistId: "line" })) || 0;
                            for (let i = 0; i < lineCount; i++) {
                                const creditVal = Number(objRecord.getSublistValue({
                                    sublistId: "line", fieldId: 'credit', line: i
                                })) || 0;

                                const debitVal = Number(objRecord.getSublistValue({
                                    sublistId: "line", fieldId: 'debit', line: i
                                })) || 0;

                                const kind = creditVal > 0 ? 'credit' : (debitVal > 0 ? 'debit' : null);
                                updateLineMap[kind] = i
                            }
                        }

                        log.audit("updateLineMap", updateLineMap)
                        for (var z = 0; z < value.length; z++) {

                            log.debug("value[z]", value[z])

                            if (update == true) {
                                var lineApply = null
                                if ("credit" in value[z]) {
                                    lineApply = updateLineMap["credit"]
                                }
                                if ("debit" in value[z]) {
                                    lineApply = updateLineMap["debit"]
                                }

                                if (lineApply == null) {
                                    continue;
                                }

                                log.debug('lineApply', lineApply);

                                objRecord.selectLine({
                                    sublistId: 'line',
                                    line: lineApply
                                });
                            }
                            else {
                                objRecord.selectNewLine({
                                    sublistId: 'line'
                                });
                            }


                            for (const [k, v] of Object.entries(value[z])) {

                                if (campiLineaNonGestiti.includes(k)) {
                                    continue
                                }

                                objRecord.setCurrentSublistValue({
                                    sublistId: key,
                                    fieldId: k,
                                    value: v,
                                    ignoreFieldChange: true
                                });
                                log.debug("settato campo " + k + " con valore", v)
                            }

                            objRecord.commitLine({
                                sublistId: key
                            });
                        }

                    }
                    else if (key == "trandate") {
                        var parts = value.split('/');
                        var newDate = new Date(parts[2], parts[1] - 1, parts[0]);

                        objRecord.setValue({
                            fieldId: key,
                            value: newDate
                        });
                    }
                    else {

                        var chiave = key;
                        var valore = value;

                        objRecord.setValue({
                            fieldId: chiave,
                            value: valore
                        });
                        log.debug("settato campo di testata: " + chiave, valore)
                    }

                }
                log.debug("objRecord", objRecord)


                var id = objRecord.save({
                    ignoreMandatoryFields: true
                });
                log.debug("id journal: ", id);

                payload_log["custrecord_xxns_internalid_journal"] = id

                var data = {}
                data["externalid"] = externalId;
                data["internalid"] = id;
                data["error"] = {
                    "titolo": "",
                    "descrizione": ""
                }

                response.push(data);
            } catch (e) {
                var data = {}
                var messageErr = ""
                data["externalid"] = externalId;
                data["internalid"] = "";


                if (e.message) {
                    log.error("error", e.message)
                    data["error"] = {
                        "titolo": e.message,
                        "descrizione": e
                    }
                    messageErr = e.message
                }
                else {
                    log.error("error", e)
                    data["error"] = {
                        "titolo": "",
                        "descrizione": e

                    }
                    messageErr = e;
                }

                payload_log["custrecord_xxns_errore_titolo_journal"] = data["error"]["titolo"]
                payload_log["custrecord_xxns_errore_descr_journal"] = JSON.stringify(data["error"]["descrizione"])

                response.push(data)

                var logRecord = record.create({
                    type: "customrecord_hl_journalentry_log",
                    isDynamic: true,
                })

                for (const [key, value] of Object.entries(payload_log)) {
                    logRecord.setValue({
                        fieldId: key,
                        value: value
                    })
                }
                var logId = logRecord.save();

                log.debug("payload_log", payload_log)
                log.debug("response", response)

                var resp = ERR.create({
                    name: 400,
                    message: messageErr,
                    notifyOff: true
                })
                throw resp.cause

            }
            var logRecord = record.create({
                type: "customrecord_hl_journalentry_log",
                isDynamic: true,
            })


            for (const [key, value] of Object.entries(payload_log)) {
                logRecord.setValue({
                    fieldId: key,
                    value: value
                })
            }
            var logId = logRecord.save();

            log.debug("payload_log", payload_log)
            log.debug("response", response)
            return JSON.stringify(response)
        }

        return { post }

    });
