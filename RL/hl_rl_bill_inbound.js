/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
define(['N/https', 'N/log', 'N/search', 'N/record', 'N/error'],
    /**
 * @param{https} https
 * @param{log} log
 * @param{search} search
 */
    (https, log, search, record, ERR) => {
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

                payload_log["custrecord_xxns_errore_titolo_bill"] = data["error"]["titolo"]
                payload_log["custrecord_xxns_errore_descr_bill"] = JSON.stringify(data["error"]["descrizione"])

                //LOG Manage
                var logRecord = record.create({
                    type: "customrecord_hl_bill_log",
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

        function raiseError(bill, payload_log, errorString) {
            var responseError = []
            log.error(errorString);
            var data = {}
            data["externalid"] = "";
            data["internalid"] = "";
            data["error"] = {
                "titolo": errorString,
                "descrizione": bill
            }
            responseError.push(data)

            payload_log["custrecord_xxns_errore_titolo_bill"] = data["error"]["titolo"]
            payload_log["custrecord_xxns_errore_descr_bill"] = JSON.stringify(data["error"]["descrizione"])

            //LOG Manage
            var logRecord = record.create({
                type: "customrecord_hl_bill_log",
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


        const post = (requestBody) => {

            var s = search.load({
                id: "customsearchxxns_bill_put_esempio",
            });


            s.run().each(function (res) {
                log.debug("res", res)
                return true;
            });

            //accettare anche l'update

            var response = []

            log.debug("requestBody", requestBody);
            var payload_log = {
                "custrecord_xxns_payload_bill": JSON.stringify(requestBody),
            }

            responseError = manageError("externalid", requestBody, payload_log)

            var externalId = requestBody["externalid"]
            payload_log["custrecord_xxns_externalid_bill"] = externalId;
            //custrecord_xxns_internalid_bill

            try {


                //Inserire controlli

                let objRecord;
                //Inserire controlli
                if ("internalid" in requestBody) {
                    responseError = manageError("internalid", requestBody, payload_log)
                    objRecord = record.load({
                        type: 'vendorbill',
                        id: requestBody["internalid"],
                        isDynamic: true
                    });
                }
                else {

                    objRecord = record.create({
                        type: 'vendorbill',
                        isDynamic: true
                    });
                }

                var campiLineaNonGestiti = ["line"]
                var campiTestataNonGestiti = ["internalid"]
                var campiDate = ["trandate", "custbody_nexil_numb_vendorbillrefdate"]
                //array contenete le linee inviate nel payload
                // var lineeGestite = [];
                for (const [key, value] of Object.entries(requestBody)) {

                    if (campiTestataNonGestiti.includes(key)) {
                        continue
                    }

                    if ((typeof value) == "object" && (value != null)) {
                        for (var z = 0; z < value.length; z++) {

                            log.debug("value[z]", value[z])

                            //var lineid = value[z].line
                            objRecord.selectNewLine({
                                sublistId: key
                            });
                            if ("line" in value[z]) {
                                var lineApply = objRecord.findSublistLineWithValue({
                                    sublistId: key,
                                    fieldId: 'line',
                                    value: value[z]["line"]
                                });
                                log.debug('lineApply', lineApply);

                                objRecord.selectLine({
                                    sublistId: key,
                                    line: lineApply
                                });
                            }
                            else {
                                objRecord.selectNewLine({
                                    sublistId: key
                                });
                            }

                            // lineeGestite.push(line)

                            //log.debug("line", line)

                            //log.debug("value[z]", value[z])
                            //log.debug("key", key);

                            for (const [k, v] of Object.entries(value[z])) {
                                // log.debug("k", k)
                                // log.debug("v", v)
                                if (campiLineaNonGestiti.includes(k)) {
                                    continue
                                }

                                objRecord.setCurrentSublistValue({
                                    sublistId: key,
                                    fieldId: k,
                                    value: v,
                                    //ignoreFieldChange: true
                                });
                                log.debug("settato campo " + k + " con valore", v)
                            }

                            objRecord.commitLine({
                                sublistId: key
                            });
                        }

                    }
                    else if (campiDate.includes(key)) {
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
                        // if (key == "xxns_ship_status_wms") {
                        //     chiave = "shipstatus"
                        // }
                        //log.debug("key", key);
                        objRecord.setValue({
                            fieldId: chiave,
                            value: valore
                        });
                        log.debug("settato campo di testata: " + chiave, valore)
                    }
                    //log.debug("value", value);
                }
                log.debug("objRecord", objRecord)

                // Debug: Stampa tutte le linee prima di salvare
                // log.debug("Verifica linee del bill entry prima del salvataggio:");
                // for (var i = 0; i < objRecord.getLineCount({ sublistId: 'line' }); i++) {
                //     var lineData = {};

                //     // Estrai i valori per ogni campo della linea
                //     lineData['account'] = objRecord.getSublistValue({ sublistId: 'line', fieldId: 'account', line: i });
                //     lineData['creditamount'] = objRecord.getSublistValue({ sublistId: 'line', fieldId: 'creditamount', line: i });
                //     lineData['debitamount'] = objRecord.getSublistValue({ sublistId: 'line', fieldId: 'debitamount', line: i });
                //     lineData['entity'] = objRecord.getSublistValue({ sublistId: 'line', fieldId: 'entity', line: i });
                //     lineData['department'] = objRecord.getSublistValue({ sublistId: 'line', fieldId: 'department', line: i });
                //     lineData['memo'] = objRecord.getSublistValue({ sublistId: 'line', fieldId: 'memo', line: i });

                //     log.debug("Dati linea " + i + ": ", lineData);
                // }

                var id = objRecord.save({
                    ignoreMandatoryFields: true
                });
                log.debug("id bill: ", id);

                payload_log["custrecord_xxns_internalid_bill"] = id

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

                payload_log["custrecord_xxns_errore_titolo_bill"] = data["error"]["titolo"]
                payload_log["custrecord_xxns_errore_descr_bill"] = JSON.stringify(data["error"]["descrizione"])

                response.push(data)

                var logRecord = record.create({
                    type: "customrecord_hl_bill_log",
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
                type: "customrecord_hl_bill_log",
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
