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

                payload_log["custrecord_xxns_errore_titolo_vendor"] = data["error"]["titolo"]
                payload_log["custrecord_xxns_errore_descr_vendor"] = JSON.stringify(data["error"]["descrizione"])

                //LOG Manage
                var logRecord = record.create({
                    type: "customrecord_hl_vendor_log",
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

        function raiseError(vendor, payload_log, errorString) {
            var responseError = []
            log.error(errorString);
            var data = {}
            data["externalid"] = "";
            data["internalid"] = "";
            data["error"] = {
                "titolo": errorString,
                "descrizione": vendor
            }
            responseError.push(data)

            payload_log["custrecord_xxns_errore_titolo_vendor"] = data["error"]["titolo"]
            payload_log["custrecord_xxns_errore_descr_vendor"] = JSON.stringify(data["error"]["descrizione"])

            //LOG Manage
            var logRecord = record.create({
                type: "customrecord_hl_vendor_log",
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


            var custrecord_esterni = {}
            var custrecord_esterni_list = ["customrecordxxxns_vendor_taxcode", "customrecord_nexil_numbflow"]


            // var s = search.load({
            //     id: "customsearchwth_integration_vendor_put",
            // });


            // s.run().each(function (res) {
            //     log.debug("res", res)
            // });

            //accettare anche l'update

            var response = []

            log.debug("requestBody", requestBody);
            var payload_log = {
                "custrecord_xxns_payload_vendor": JSON.stringify(requestBody),
            }

            responseError = manageError("externalid", requestBody, payload_log)

            var externalId = requestBody["externalid"]
            payload_log["custrecord_xxns_externalid_vendor"] = externalId;
            //custrecord_xxns_internalid_vendor

            try {


                //Inserire controlli
                let objRecord;
                let update = false;
                //Inserire controlli
                if ("internalid" in requestBody) {
                    responseError = manageError("internalid", requestBody, payload_log)
                    objRecord = record.load({
                        type: 'vendor',
                        id: requestBody["internalid"],
                        isDynamic: true
                    });
                    update = true;
                }
                else {
                    objRecord = record.create({
                        type: 'vendor',
                        isDynamic: true
                    });
                }

                var campiLineaNonGestiti = []
                var campiTestataNonGestiti = []
                //array contenete le linee inviate nel payload
                // var lineeGestite = [];
                for (const [key, value] of Object.entries(requestBody)) {

                    if (campiTestataNonGestiti.includes(key)) {
                        continue
                    }

                    if (custrecord_esterni_list.includes(key)) {
                        custrecord_esterni[key] = value
                        continue
                    }

                    if ((typeof value) == "object" && (value != null)) {
                        for (var z = 0; z < value.length; z++) {

                            log.debug("value[z]", value[z])

                            //var lineid = value[z].line
                            if (update == true) {
                                log.debug("update per line", 1)
                                objRecord.selectLine({
                                    sublistId: key,
                                    line: 0
                                });
                            }
                            else {
                                objRecord.selectNewLine({
                                    sublistId: key
                                });
                            }

                            // lineeGestite.push(line)

                            //log.debug("test", "line")

                            //log.debug("value[z]", value[z])
                            //log.debug("key", key);

                            for (const [k, v] of Object.entries(value[z])) {

                                if ((typeof v) == "object" && (value != null)) {
                                    //TODO: manage update
                                    const subrec = objRecord.getCurrentSublistSubrecord({
                                        sublistId: key,
                                        fieldId: k
                                    });
                                    log.debug("subrec", subrec)
                                    for (const [kk, vv] of Object.entries(v)) {
                                        log.debug("kk", kk)
                                        log.debug("vv", vv)
                                        subrec.setValue({ fieldId: kk, value: vv, ignoreFieldChange: true });
                                    }

                                } else {

                                    // log.debug("k", k)
                                    // log.debug("v", v)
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
                            }

                            objRecord.commitLine({
                                sublistId: key
                            });
                        }
                    }

                    // }
                    // else if (key == "trandate") {
                    //     var parts = value.split('/');
                    //     var newDate = new Date(parts[2], parts[1] - 1, parts[0]);

                    //     objRecord.setValue({
                    //         fieldId: key,
                    //         value: newDate
                    //     });
                    // }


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

                    //log.debug("value", value);
                }
                log.debug("objRecord", objRecord)

                // Debug: Stampa tutte le linee prima di salvare
                // log.debug("Verifica linee del vendor  prima del salvataggio:");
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
                log.debug("id vendor: ", id);

                //set custom record esterni
                for (const [key, value] of Object.entries(custrecord_esterni)) {
                    const rec = record.create({
                        type: key, // <-- tipo del record personalizzato
                        isDynamic: true,
                    });
                    log.debug("rec", rec)
                    var chiave = "custrecord_nexil_numbflow_vend"
                    if (key == "customrecordxxxns_vendor_taxcode") {
                        chiave = "custrecordxxxns_vendorname"
                    }
                    rec.setValue({
                        fieldId: chiave,
                        value: id
                    });
                    for (var z = 0; z < value.length; z++) {
                        for (const [k, v] of Object.entries(value[z])) {
                            rec.setValue({
                                fieldId: k,
                                value: v,
                                ignoreFieldChange: true
                            });
                        }
                    }
                    log.debug("campi settati provo a salvare")
                    var id_rec_esterno = rec.save({
                    });
                    log.debug("salvato rec esterno per " + key, id_rec_esterno)
                }

                payload_log["custrecord_xxns_internalid_vendor"] = id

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

                payload_log["custrecord_xxns_errore_titolo_vendor"] = data["error"]["titolo"]
                payload_log["custrecord_xxns_errore_descr_vendor"] = JSON.stringify(data["error"]["descrizione"])

                response.push(data)

                var logRecord = record.create({
                    type: "customrecord_hl_vendor_log",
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
                type: "customrecord_hl_vendor_log",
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
