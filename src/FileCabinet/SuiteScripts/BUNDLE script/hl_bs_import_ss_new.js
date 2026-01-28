/**
 * @NApiVersion 2.1
 * @NScriptType BundleInstallationScript
 */
define(['N/log', 'N/search'],
    /**
     * @param {N/log} log
     * @param {N/search} search
     */

    (log, search) => {

        function safeCreateColumn(config) {
            try {
                return search.createColumn(config);
            } catch (e) {
                log.debug('Colonna non disponibile, la salto', {
                    name: config.name,
                    label: config.label,
                    error: e.message
                });
                return null;
            }
        }


        function createSearch(options) {
            var opts = Object.assign({}, options);
            if (Array.isArray(opts.columns)) {
                opts.columns = opts.columns.filter(Boolean);
            }
            return search.create(opts);
        }

        /**
         * Defines the function that is executed before a bundle is installed for the first time in a target account.
         * @param {Object} params
         * @param {number} params.version - Version of the bundle being installed
         * @since 2016.1
         */
        const beforeInstall = (params) => {

        }

        /**
         * Defines the function that is executed after a bundle is installed for the first time in a target account.
         * @param {Object} params
         * @param {number} params.version - Version of the bundle being installed
         * @since 2016.1
         */
        const afterInstall = (params) => {

            //SS
            var rawColumns = [
                safeCreateColumn({ name: "custbodyxxns_wth_externalid", label: "WTH - External ID " }),
                safeCreateColumn({ name: "internalid", label: "Internal ID" }),
                safeCreateColumn({ name: "externalid", label: "External ID" }),
                safeCreateColumn({ name: "line", label: "Line ID" }),
                safeCreateColumn({ name: "statusref", label: "Status" }),
                safeCreateColumn({ name: "trandate", label: "Date" }),
                safeCreateColumn({
                    name: "internalid",
                    join: "vendor",
                    label: "Vendor"
                }),
                safeCreateColumn({
                    name: "vatregnumber",
                    join: "vendor",
                    label: "Vendor Tax Number"
                }),
                safeCreateColumn({
                    name: "custentity_nexil_fiscal_code",
                    join: "vendor",
                    label: "Vendor Fiscal Code"
                }),
                safeCreateColumn({ name: "tranid", label: "Document Number" }),
                safeCreateColumn({ name: "amount", label: "Amount Total" }),
                safeCreateColumn({ name: "taxtotal", label: "Tax" }),
                safeCreateColumn({ name: "currency", label: "Currency" }),
                safeCreateColumn({
                    name: "internalid",
                    join: "subsidiary",
                    label: "Subsidiary"
                }),
                safeCreateColumn({
                    name: "internalid",
                    join: "location",
                    label: "Location"
                }),
                safeCreateColumn({
                    name: "internalid",
                    join: "department",
                    label: "Department"
                }),
                safeCreateColumn({
                    name: "internalid",
                    join: "class",
                    label: "Class"
                }),
                safeCreateColumn({ name: "custbody_nexil_numb_vendorbillrefdate", label: "[NExIL] Vendor Bill Reference Date" }),
                safeCreateColumn({ name: "custbody_nexil_numb_vendorbillrefnum", label: "[NExIL] Vendor Bill Reference Number" }),
                safeCreateColumn({
                    name: "internalid",
                    join: "CUSTCOL_NONDEDUCTIBLE_ACCOUNT",
                    label: "Expense Account :"
                })
            ]

            // qui filtri i null
            var columns = rawColumns.filter(function (c) { return c !== null; });

            //TODO: inserire la creazione di tutte le ss necessarie
            var transactionSearchObj = createSearch({
                type: "transaction",
                //settings: [{ "name": "consolidationtype", "value": "ACCTTYPE" }, { "name": "includeperiodendtransactions", "value": "F" }],
                filters:
                    [
                        ["type", "anyof", "VendBill", "VendCred"],
                        "AND",
                        ["mainline", "is", "T"],
                        "AND",
                        ["taxline", "is", "F"],
                        "AND",
                        ["status", "anyof", "VendBill:A"],
                        "AND",
                        ["subsidiary", "anyof", "@ALL@"]
                    ],
                columns: columns
            });
            // var searchResultCount = transactionSearchObj.runPaged().count;
            // log.debug("transactionSearchObj result count", searchResultCount);
            // transactionSearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            transactionSearchObj.id = "customsearch_wth_integration_bills";
            transactionSearchObj.title = "[WTH] - BILL";
            transactionSearchObj.isPublic = true;
            var newSearchId = transactionSearchObj.save();

            log.debug("newSearchId", newSearchId)


            //SS

            //SS
            var rawColumns = [
                safeCreateColumn({ name: "externalid", label: "External ID" }),
                safeCreateColumn({ name: "internalid", label: "Internal ID" }),
                safeCreateColumn({ name: "datecreated", label: "Date Created" }),
                safeCreateColumn({ name: "altname", label: "Name" }),
                safeCreateColumn({ name: "companyname", label: "Company Name" }),
                safeCreateColumn({ name: "vatregnumber", label: "Tax Number" }),
                safeCreateColumn({ name: "custentity_nexil_fiscal_code", label: "[NExIL] Fiscal Code" }),
                safeCreateColumn({
                    name: "internalid",
                    join: "mseSubsidiary",
                    label: "Subsidiary"
                }),
                safeCreateColumn({ name: "terms", label: "Terms" }),
                safeCreateColumn({
                    name: "internalid",
                    join: "CUSTENTITY_NEXIL_PAYMENT_METHOD",
                    label: "Payment Method"
                }),
                safeCreateColumn({
                    name: "internalid",
                    join: "CUSTRECORD_NEXIL_NUMBFLOW_VEND",
                    label: "Default Numbering Flow"
                }),
                safeCreateColumn({ name: "address1", label: "Address 1" }),
                safeCreateColumn({ name: "city", label: "City" }),
                safeCreateColumn({ name: "state", label: "State/Province" }),
                safeCreateColumn({ name: "countrycode", label: "Country Code" }),
                safeCreateColumn({
                    name: "internalid",
                    join: "account",
                    label: "Default Payables Account"
                }),
                safeCreateColumn({
                    name: "internalid",
                    join: "expAccount",
                    label: "Default Expense Account"
                }),
                safeCreateColumn({
                    name: "custrecordxxns_subsidiary_vendor",
                    join: "CUSTRECORDXXXNS_VENDORNAME",
                    label: "Subsidiary Vendor"
                }),
                safeCreateColumn({
                    name: "custrecordxxns_vendor_tax_code",
                    join: "CUSTRECORDXXXNS_VENDORNAME",
                    label: "Tax Code Vendor"
                }),
                safeCreateColumn({
                    name: "currency",
                    join: "VendorCurrencyBalance",
                    label: "Currency"
                })
            ]


            // qui filtri i null
            var columns = rawColumns.filter(function (c) { return c !== null; });

            var vendorSearchObj = createSearch({
                type: "vendor",
                filters:
                    [
                        ["msesubsidiary.name", "isnot", "Parent Company"]
                    ],
                columns: columns
            });
            // var searchResultCount = vendorSearchObj.runPaged().count;
            // log.debug("vendorSearchObj result count", searchResultCount);
            // vendorSearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            vendorSearchObj.id = "customsearch_wth_integration_vendor";
            vendorSearchObj.title = "[WTH] - Vendor";
            vendorSearchObj.isPublic = true;
            var newSearchId = vendorSearchObj.save();

            log.debug("newSearchId", newSearchId)


            //SS
            var rawColumns =
                [
                    safeCreateColumn({ name: "internalid", label: "Internal ID" }),
                    safeCreateColumn({ name: "number", label: "Number" }),
                    safeCreateColumn({ name: "name", label: "Name" }),
                    safeCreateColumn({ name: "description", label: "Description" }),
                    safeCreateColumn({ name: "type", label: "Account Type" }),
                    safeCreateColumn({
                        name: "formulatext",
                        formula: "CASE   WHEN {subsidiary} LIKE '%Blazewood Limited%'        AND {subsidiary} LIKE '%Ciaobooking SRL%'        AND {subsidiary} LIKE '%HELIUM SRL%'        AND {subsidiary} LIKE '%Parent Company%'   THEN 'ALL'   ELSE     RTRIM(       CASE WHEN {subsidiary} LIKE '%Blazewood Limited%' THEN '6;' ELSE '' END ||       CASE WHEN {subsidiary} LIKE '%Ciaobooking SRL%' THEN '7;' ELSE '' END ||       CASE WHEN {subsidiary} LIKE '%HELIUM SRL%' THEN '2;' ELSE '' END,     ';') END",
                        label: "Subsidiary"
                    })
                ]

            // qui filtri i null
            var columns = rawColumns.filter(function (c) { return c !== null; });

            var accountSearchObj = createSearch({
                type: "account",
                filters:
                    [
                        ["issummary", "is", "F"]
                    ],
                columns: columns
            });
            // var searchResultCount = accountSearchObj.runPaged().count;
            // log.debug("accountSearchObj result count", searchResultCount);
            // accountSearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            accountSearchObj.id = "customsearch_wth_integration_account";
            accountSearchObj.title = "[WTH] - Chart of Accounts";
            accountSearchObj.isPublic = true;
            var newSearchId = accountSearchObj.save();

            log.debug("newSearchId", newSearchId)



            //SS
            var rawColumns =
                [
                    safeCreateColumn({ name: "internalid", label: "Internal ID" }),
                    safeCreateColumn({ name: "name", label: "Name" }),
                    safeCreateColumn({ name: "description", label: "Description" }),
                    safeCreateColumn({ name: "rate", label: "Rate" }),
                    safeCreateColumn({
                        name: "formulatext",
                        formula: "CASE   WHEN {subsidiary} LIKE '%Blazewood Limited%'        AND {subsidiary} LIKE '%Ciaobooking SRL%'        AND {subsidiary} LIKE '%HELIUM SRL%'        AND {subsidiary} LIKE '%Parent Company%'   THEN 'ALL'   ELSE     RTRIM(       CASE WHEN {subsidiary} LIKE '%Blazewood Limited%' THEN '6;' ELSE '' END ||       CASE WHEN {subsidiary} LIKE '%Ciaobooking SRL%' THEN '7;' ELSE '' END ||       CASE WHEN {subsidiary} LIKE '%HELIUM SRL%' THEN '2;' ELSE '' END,     ';') END",
                        label: "Subsidiary"
                    }),
                    safeCreateColumn({ name: "custrecord_nexil_tax_code_nature", label: "[NExIL] Tax Code Nature" }),
                    safeCreateColumn({ name: "custrecord_nexil_eleinv_referencenorm", label: "[NExIL] Reference Normative" })
                ]

            // qui filtri i null
            var columns = rawColumns.filter(function (c) { return c !== null; });

            var salestaxitemSearchObj = createSearch({
                type: "salestaxitem",
                filters:
                    [
                    ],
                columns: columns
            });
            // var searchResultCount = salestaxitemSearchObj.runPaged().count;
            // log.debug("salestaxitemSearchObj result count", searchResultCount);
            // salestaxitemSearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            salestaxitemSearchObj.id = "customsearch_wth_integration_taxcode";
            salestaxitemSearchObj.title = "[WTH] - Tax Code";
            salestaxitemSearchObj.isPublic = true;
            var newSearchId = salestaxitemSearchObj.save();

            log.debug("newSearchId", newSearchId)


            //SS

            var rawColumns =
                [
                    safeCreateColumn({ name: "internalid", label: "Internal ID" }),
                    safeCreateColumn({ name: "itemid", label: "Name" }),
                    safeCreateColumn({
                        name: "formulatext",
                        formula: "case when{department} in ('AFC (Test)') then 1 when{department} in ('OVERHEAD') then 2 when {department} in ('S-AE') then 7 else 0  end",
                        label: "Department"
                    }),
                    safeCreateColumn({
                        name: "formulatext",
                        formula: "CASE   WHEN {subsidiary} LIKE '%Blazewood Limited%'        AND {subsidiary} LIKE '%Ciaobooking SRL%'        AND {subsidiary} LIKE '%HELIUM SRL%'        AND {subsidiary} LIKE '%Parent Company%'   THEN 'ALL'   ELSE     RTRIM(       CASE WHEN {subsidiary} LIKE '%Blazewood Limited%' THEN '6;' ELSE '' END ||       CASE WHEN {subsidiary} LIKE '%Ciaobooking SRL%' THEN '7;' ELSE '' END ||       CASE WHEN {subsidiary} LIKE '%HELIUM SRL%' THEN '2;' ELSE '' END,     ';') END",
                        label: "Subsidiary"
                    }),
                    //safeCreateColumn({ name: "purchaseunit", label: "Primary Purchase Unit" }),//TODO
                    safeCreateColumn({ name: "purchasedescription", label: "Purchase Description" }),
                    safeCreateColumn({ name: "expenseaccount", label: "Expense/COGS Account" }),
                    safeCreateColumn({ name: "taxschedule", label: "Tax Schedule" })
                ]

            // qui filtri i null
            var columns = rawColumns.filter(function (c) { return c !== null; });

            var itemSearchObj = createSearch({
                type: "item",
                filters:
                    [
                        ["subtype", "anyof", "Purchase"]
                    ],
                columns: columns
            });
            // var searchResultCount = itemSearchObj.runPaged().count;
            // log.debug("itemSearchObj result count", searchResultCount);
            // itemSearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            itemSearchObj.id = "customsearch_wth_integration_item";
            itemSearchObj.title = "[WTH] - Item";
            itemSearchObj.isPublic = true;
            var newSearchId = itemSearchObj.save();

            log.debug("newSearchId", newSearchId)


            //ss
            var rawColumns =

                [
                    safeCreateColumn({ name: "internalid", label: "Internal ID" }),
                    safeCreateColumn({ name: "name", label: "Name" }),
                    safeCreateColumn({
                        name: "formulatext",
                        formula: "CASE   WHEN {subsidiary} LIKE '%Blazewood Limited%'        AND {subsidiary} LIKE '%Ciaobooking SRL%'        AND {subsidiary} LIKE '%HELIUM SRL%'        AND {subsidiary} LIKE '%Parent Company%'   THEN 'ALL'   ELSE     RTRIM(       CASE WHEN {subsidiary} LIKE '%Blazewood Limited%' THEN '6;' ELSE '' END ||       CASE WHEN {subsidiary} LIKE '%Ciaobooking SRL%' THEN '7;' ELSE '' END ||       CASE WHEN {subsidiary} LIKE '%HELIUM SRL%' THEN '2;' ELSE '' END,     ';') END",
                        label: "Subsidiary"
                    })
                ]

            // qui filtri i null
            var columns = rawColumns.filter(function (c) { return c !== null; });

            var departmentSearchObj = createSearch({
                type: "department",
                filters:
                    [
                        ["isinactive", "is", "F"]
                    ],
                columns: columns
            });
            // var searchResultCount = departmentSearchObj.runPaged().count;
            // log.debug("departmentSearchObj result count", searchResultCount);
            // departmentSearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            departmentSearchObj.id = "customsearch_wth_integration_department";
            departmentSearchObj.title = "[WTH] - Department";
            departmentSearchObj.isPublic = true;
            var newSearchId = departmentSearchObj.save();

            log.debug("newSearchId", newSearchId)

            //SS
            var rawColumns =

                [
                    safeCreateColumn({ name: "internalid", label: "Internal ID" }),
                    safeCreateColumn({ name: "name", label: "Name" }),
                    safeCreateColumn({ name: "subsidiary", label: "Subsidiary" }),
                    safeCreateColumn({
                        name: "formulatext",
                        formula: "case when{subsidiary} in ('HELIUM SRL') then 2 when{subsidiary} in ('Blazewood Limited') then 6 when {subsidiary} in ('Ciaobooking SRL') then 7  else 0 end",
                        label: "Formula (Text)"
                    })
                ]

            // qui filtri i null
            var columns = rawColumns.filter(function (c) { return c !== null; });

            var classificationSearchObj = createSearch({
                type: "classification",
                filters:
                    [
                    ],
                columns: columns
            });
            // var searchResultCount = classificationSearchObj.runPaged().count;
            // log.debug("classificationSearchObj result count", searchResultCount);
            // classificationSearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            classificationSearchObj.id = "customsearch_wth_integration_class";
            classificationSearchObj.title = "[WTH] - Class";
            classificationSearchObj.isPublic = true;
            var newSearchId = classificationSearchObj.save();

            log.debug("newSearchId", newSearchId)

            //SS
            var rawColumns =

                [
                    safeCreateColumn({ name: "internalid", label: "Internal ID" }),
                    safeCreateColumn({ name: "name", label: "Name" }),
                    safeCreateColumn({
                        name: "formulatext",
                        formula: "case when{subsidiary} in ('HELIUM SRL') then 2 when{subsidiary} in ('Blazewood Limited') then 6 when {subsidiary} in ('Ciaobooking SRL') then 7 else 0 end",
                        label: "Subsidiary"
                    }),
                    safeCreateColumn({
                        name: "address",
                        join: "address",
                        label: "Address"
                    })
                ]

            // qui filtri i null
            var columns = rawColumns.filter(function (c) { return c !== null; });

            var locationSearchObj = createSearch({
                type: "location",
                filters:
                    [
                    ],
                columns: columns
            });
            // var searchResultCount = locationSearchObj.runPaged().count;
            // log.debug("locationSearchObj result count", searchResultCount);
            // locationSearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            locationSearchObj.id = "customsearch2808";
            locationSearchObj.title = "[WTH] - Location";
            locationSearchObj.isPublic = true;
            var newSearchId = locationSearchObj.save();

            log.debug("newSearchId", newSearchId)

            //SS

            var rawColumns =

                [
                    safeCreateColumn({ name: "internalid", label: "Internal ID" }),
                    safeCreateColumn({ name: "name", label: "Name" }),
                    safeCreateColumn({
                        name: "internalid",
                        join: "CUSTRECORD_NEXIL_NUMB_FLOW_SUB",
                        label: "Subsidiary "
                    }),
                    safeCreateColumn({ name: "custrecordxxns_whitless", label: "XXNS Default Numbering" })
                ]

            // qui filtri i null
            var columns = rawColumns.filter(function (c) { return c !== null; });

            var customrecord_nexil_numb_flowSearchObj = createSearch({
                type: "customrecord_nexil_numb_flow",
                filters:
                    [
                        ["custrecordxxns_nf_whitless", "is", "T"]
                    ],
                columns: columns
            });
            // var searchResultCount = customrecord_nexil_numb_flowSearchObj.runPaged().count;
            // log.debug("customrecord_nexil_numb_flowSearchObj result count", searchResultCount);
            // customrecord_nexil_numb_flowSearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            customrecord_nexil_numb_flowSearchObj.id = "customsearch_wth_integration_numb_flow";
            customrecord_nexil_numb_flowSearchObj.title = "[WTH] -  Numbering Flow";
            customrecord_nexil_numb_flowSearchObj.isPublic = true;
            var newSearchId = customrecord_nexil_numb_flowSearchObj.save();

            log.debug("newSearchId", newSearchId)

            //SS

            var rawColumns =

                [
                    safeCreateColumn({ name: "internalid", label: "Internal ID" }),
                    safeCreateColumn({ name: "name", label: "Name" }),
                    safeCreateColumn({ name: "custrecord_nexil_numb_ftx_ttype", label: "Transaction Type" }),
                    safeCreateColumn({
                        name: "internalid",
                        join: "CUSTRECORD_NEXIL_NUMB_FTX_FLOWREF",
                        label: "Flow"
                    }),
                    safeCreateColumn({
                        name: "internalid",
                        join: "CUSTRECORD_NEXIL_NUMB_FTX_SEQREF",
                        label: "Sequence"
                    }),
                    safeCreateColumn({ name: "custrecord_nexil_numb_ftx_eidoc", label: "EI Document type" })
                ]

            // qui filtri i null
            var columns = rawColumns.filter(function (c) { return c !== null; });

            var customrecord_nexil_numb_flow_transSearchObj = createSearch({
                type: "customrecord_nexil_numb_flow_trans",
                filters:
                    [
                    ],
                columns: columns
            });
            // var searchResultCount = customrecord_nexil_numb_flow_transSearchObj.runPaged().count;
            // log.debug("customrecord_nexil_numb_flow_transSearchObj result count", searchResultCount);
            // customrecord_nexil_numb_flow_transSearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            customrecord_nexil_numb_flow_transSearchObj.id = "customsearch_wth_integration_flow_tran";
            customrecord_nexil_numb_flow_transSearchObj.title = "[WTH] - Numbering Flow Transaction";
            customrecord_nexil_numb_flow_transSearchObj.isPublic = true;
            var newSearchId = customrecord_nexil_numb_flow_transSearchObj.save();

            log.debug("newSearchId", newSearchId)

            //SS

            var rawColumns =

                [
                    safeCreateColumn({ name: "externalid", label: "External ID" }),
                    safeCreateColumn({ name: "statusref", label: "Status" }),
                    safeCreateColumn({ name: "trandate", label: "Date" }),
                    safeCreateColumn({ name: "entity", label: "Vendor" }),
                    safeCreateColumn({ name: "tranid", label: "Document Number" }),
                    safeCreateColumn({ name: "amount", label: "Amount Total" }),
                    safeCreateColumn({ name: "taxtotal", label: "Tax" }),
                    safeCreateColumn({ name: "currency", label: "Currency" }),
                    safeCreateColumn({ name: "subsidiary", label: "Subsidiary" }),
                    safeCreateColumn({ name: "location", label: "Location" }),
                    safeCreateColumn({ name: "department", label: "Department" }),
                    safeCreateColumn({ name: "class", label: "Class" })
                ]

            // qui filtri i null
            var columns = rawColumns.filter(function (c) { return c !== null; });

            var transactionSearchObj = createSearch({
                type: "transaction",
                //settings: [{ "name": "consolidationtype", "value": "ACCTTYPE" }, { "name": "includeperiodendtransactions", "value": "F" }],
                filters:
                    [
                        ["type", "anyof", "VendBill", "VendCred"],
                        "AND",
                        ["mainline", "is", "T"],
                        "AND",
                        ["taxline", "is", "F"],
                        "AND",
                        ["status", "anyof", "VendBill:A"]
                    ],
                columns: columns
            });
            // var searchResultCount = transactionSearchObj.runPaged().count;
            // log.debug("transactionSearchObj result count", searchResultCount);
            // transactionSearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            transactionSearchObj.id = "customsearch_wth_integration_bills_2";
            transactionSearchObj.title = "[WTH] - BILL - test";
            transactionSearchObj.isPublic = true;
            var newSearchId = transactionSearchObj.save();

            log.debug("newSearchId", newSearchId)

            //SS

            var rawColumns =

                [
                    safeCreateColumn({
                        name: "name",
                        join: "CUSTRECORD_NEXIL_NUMB_FTX_SEQREF",
                        label: "Name"
                    }),
                    safeCreateColumn({
                        name: "custrecord_nexil_numb_seq_sub",
                        join: "CUSTRECORD_NEXIL_NUMB_FTX_SEQREF",
                        label: "Subsidiary"
                    }),
                    safeCreateColumn({
                        name: "internalid",
                        join: "CUSTRECORD_NEXIL_NUMB_FTX_SEQREF",
                        label: "Internal ID"
                    })
                ]

            // qui filtri i null
            var columns = rawColumns.filter(function (c) { return c !== null; });

            var customrecord_nexil_numb_flow_transSearchObj = createSearch({
                type: "customrecord_nexil_numb_flow_trans",
                filters:
                    [
                    ],
                columns: columns
            });
            // var searchResultCount = customrecord_nexil_numb_flow_transSearchObj.runPaged().count;
            // log.debug("customrecord_nexil_numb_flow_transSearchObj result count", searchResultCount);
            // customrecord_nexil_numb_flow_transSearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            customrecord_nexil_numb_flow_transSearchObj.id = "customsearch_wth_integration_numb_sequen";
            customrecord_nexil_numb_flow_transSearchObj.title = "[WTH] - Numbering Sequence";
            customrecord_nexil_numb_flow_transSearchObj.isPublic = true;
            var newSearchId = customrecord_nexil_numb_flow_transSearchObj.save();

            log.debug("newSearchId", newSearchId)

            //SS

            var rawColumns =

                [
                    safeCreateColumn({ name: "internalid", label: "Internal ID" }),
                    safeCreateColumn({ name: "tranid", label: "Document Number" }),
                    safeCreateColumn({ name: "trandate", label: "Date" }),
                    safeCreateColumn({
                        name: "internalid",
                        join: "subsidiary",
                        label: "Subsidiary"
                    }),
                    safeCreateColumn({ name: "memomain", label: "Memo (Main)" }),
                    safeCreateColumn({
                        name: "internalid",
                        join: "location",
                        label: "Location"
                    }),
                    safeCreateColumn({ name: "currency", label: "Currency" }),
                    safeCreateColumn({ name: "exchangerate", label: "Exchange Rate" }),
                    safeCreateColumn({
                        name: "internalid",
                        join: "account",
                        label: "Account"
                    }),
                    safeCreateColumn({ name: "debitamount", label: "Amount (Debit)" }),
                    safeCreateColumn({ name: "creditamount", label: "Amount (Credit)" }),
                    safeCreateColumn({ name: "memo", label: "Memo" }),
                    safeCreateColumn({
                        name: "internalid",
                        join: "department",
                        label: "Department"
                    }),
                    safeCreateColumn({
                        name: "internalid",
                        join: "class",
                        label: "Class"
                    }),
                    safeCreateColumn({ name: "entity", label: "Vendor" }),
                    // safeCreateColumn({ name: "custbodyxxns_piva_cf", label: "Tax Number" }),
                    // safeCreateColumn({ name: "custbodyxxns_company_name", label: "Vendor Name " }),
                    safeCreateColumn({ name: "custbodyxxns_rif_bill", label: "Rif Bill " })
                ]

            // qui filtri i null
            var columns = rawColumns.filter(function (c) { return c !== null; });

            var transactionSearchObj = createSearch({
                type: "transaction",
                //settings: [{ "name": "consolidationtype", "value": "ACCTTYPE" }, { "name": "includeperiodendtransactions", "value": "F" }],
                filters:
                    [
                        ["taxline", "is", "F"],
                        "AND",
                        ["customgl", "is", "F"]
                    ],
                columns: columns
            });
            // var searchResultCount = transactionSearchObj.runPaged().count;
            // log.debug("transactionSearchObj result count", searchResultCount);
            // transactionSearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            transactionSearchObj.id = "customsearch_wth_journal";
            transactionSearchObj.title = "[WTH] - Journal";
            transactionSearchObj.isPublic = true;
            var newSearchId = transactionSearchObj.save();

            log.debug("newSearchId", newSearchId)

            //SS

            var rawColumns =

                [
                    safeCreateColumn({ name: "custrecordxxxns_vendorname", label: "Vendor Name " }),
                    safeCreateColumn({ name: "custrecordxxns_subsidiary_vendor", label: "Subsidiary Vendor" }),
                    safeCreateColumn({ name: "custrecordxxns_vendor_tax_code", label: "Tax Code Vendor" })
                ]

            // qui filtri i null
            var columns = rawColumns.filter(function (c) { return c !== null; });

            var customrecordxxxns_vendor_taxcodeSearchObj = createSearch({
                type: "customrecordxxxns_vendor_taxcode",
                filters:
                    [
                    ],
                columns: columns
            });
            // var searchResultCount = customrecordxxxns_vendor_taxcodeSearchObj.runPaged().count;
            // log.debug("customrecordxxxns_vendor_taxcodeSearchObj result count", searchResultCount);
            // customrecordxxxns_vendor_taxcodeSearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            customrecordxxxns_vendor_taxcodeSearchObj.id = "customsearchxxns_vendor_tax_code_search";
            customrecordxxxns_vendor_taxcodeSearchObj.title = "Vendor - Tax Code  Search";
            customrecordxxxns_vendor_taxcodeSearchObj.isPublic = true;
            var newSearchId = customrecordxxxns_vendor_taxcodeSearchObj.save();

            log.debug("newSearchId", newSearchId)

            //SS

            var rawColumns =
                [
                    safeCreateColumn({ name: "custrecordxxxns_vendorname", label: "Vendor Name " }),
                    safeCreateColumn({ name: "custrecordxxns_subsidiary_vendor", label: "Subsidiary Vendor" }),
                    safeCreateColumn({ name: "custrecordxxns_vendor_tax_code", label: "Tax Code Vendor" })
                ]

            // qui filtri i null
            var columns = rawColumns.filter(function (c) { return c !== null; });

            var customrecordxxxns_vendor_taxcodeSearchObj = createSearch({
                type: "customrecordxxxns_vendor_taxcode",
                filters:
                    [
                    ],
                columns: columns
            });
            // var searchResultCount = customrecordxxxns_vendor_taxcodeSearchObj.runPaged().count;
            // log.debug("customrecordxxxns_vendor_taxcodeSearchObj result count", searchResultCount);
            // customrecordxxxns_vendor_taxcodeSearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            customrecordxxxns_vendor_taxcodeSearchObj.id = "customsearch2818";
            customrecordxxxns_vendor_taxcodeSearchObj.title = "Custom Vendor - Tax Code  Default View";
            customrecordxxxns_vendor_taxcodeSearchObj.isPublic = true;
            var newSearchId = customrecordxxxns_vendor_taxcodeSearchObj.save();

            log.debug("newSearchId", newSearchId)

            //SS

            var rawColumns =

                [
                    safeCreateColumn({ name: "custrecord_nexil_elect_impbill_vendo", label: "Vendor" }),
                    safeCreateColumn({ name: "custrecord_nexil_elect_impbill_fisco", label: "Fiscal Code" }),
                    safeCreateColumn({ name: "custrecord_nexil_elect_impbill_taxid", label: "Tax Id" }),
                    safeCreateColumn({
                        name: "internalid",
                        join: "CUSTRECORD_NEXIL_ELECT_IMPBILL_SUBID",
                        label: "Subsidiary"
                    })
                ]

            // qui filtri i null
            var columns = rawColumns.filter(function (c) { return c !== null; });

            var customrecord_nexil_elect_import_billSearchObj = createSearch({
                type: "customrecord_nexil_elect_import_bill",
                filters:
                    [
                        ["custrecord_nexil_elect_impbill_vedid", "anyof", "@NONE@"],
                        "AND",
                        ["custrecord_nexil_elect_impbill_docty", "contains", "td17"],
                        "AND",
                        ["custrecord_nexil_elect_impbill_docty", "contains", "td18"],
                        "AND",
                        ["custrecord_nexil_elect_impbill_docty", "contains", "td19"]
                    ],
                columns: columns
            });
            // var searchResultCount = customrecord_nexil_elect_import_billSearchObj.runPaged().count;
            // log.debug("customrecord_nexil_elect_import_billSearchObj result count", searchResultCount);
            // customrecord_nexil_elect_import_billSearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            customrecord_nexil_elect_import_billSearchObj.id = "customsearch_wth_integration_vendor_sdi";
            customrecord_nexil_elect_import_billSearchObj.title = "[WTH] - Vendor SDI";
            customrecord_nexil_elect_import_billSearchObj.isPublic = true;
            var newSearchId = customrecord_nexil_elect_import_billSearchObj.save();

            log.debug("newSearchId", newSearchId)

            //SS

            var rawColumns =

                [
                    safeCreateColumn({ name: "internalid", label: "Internal ID" }),
                    safeCreateColumn({ name: "custrecord_nexil_elect_impbill_vendo", label: "Vendor" }),
                    safeCreateColumn({ name: "name", label: "Name" }),
                    safeCreateColumn({ name: "custrecord_nexil_elect_impbill_docda", label: "Document Date" }),
                    safeCreateColumn({ name: "custrecord_nexil_elect_impbill_docno", label: "Document Number" }),
                    safeCreateColumn({ name: "custrecord_nexil_elect_impbill_docty", label: "Document Type" }),
                    safeCreateColumn({
                        name: "internalid",
                        join: "CUSTRECORD_NEXIL_ELECT_IMPBILL_SUBID",
                        label: "Subsidiary"
                    }),
                    safeCreateColumn({ name: "custrecord_nexil_elect_impbill_sdiid", label: "ID SDI" }),
                    safeCreateColumn({ name: "custrecord_nexil_elect_impbill_taxid", label: "Tax Id" }),
                    safeCreateColumn({ name: "custrecord_nexil_elect_impbill_total", label: "Total Amount" })
                ]

            // qui filtri i null
            var columns = rawColumns.filter(function (c) { return c !== null; });

            var customrecord_nexil_elect_import_billSearchObj = createSearch({
                type: "customrecord_nexil_elect_import_bill",
                filters:
                    [
                        ["custrecord_nexil_elect_impbill_accou", "is", "F"],
                        "AND",
                        ["custrecord_nexil_elect_impbill_docty", "isnot", "td17"],
                        "AND",
                        ["custrecord_nexil_elect_impbill_docty", "isnot", "td18"],
                        "AND",
                        ["custrecord_nexil_elect_impbill_docty", "isnot", "td19"]
                    ],
                columns: columns
            });
            // var searchResultCount = customrecord_nexil_elect_import_billSearchObj.runPaged().count;
            // log.debug("customrecord_nexil_elect_import_billSearchObj result count", searchResultCount);
            // customrecord_nexil_elect_import_billSearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            customrecord_nexil_elect_import_billSearchObj.id = "customsearch_wth_integration_bill_notacc";
            customrecord_nexil_elect_import_billSearchObj.title = "[WTH] - Bill not Accounted";
            customrecord_nexil_elect_import_billSearchObj.isPublic = true;
            var newSearchId = customrecord_nexil_elect_import_billSearchObj.save();

            log.debug("newSearchId", newSearchId)

            //SS
            var rawColumns =
                [
                    safeCreateColumn({ name: "custrecordwth_payment_method_id", label: "[WTH] - Payment Method ID" }),
                    safeCreateColumn({ name: "custrecordwth_payment_method_name", label: "[WTH] - Payment Method Name" })
                ]

            // qui filtri i null
            var columns = rawColumns.filter(function (c) { return c !== null; });

            var customrecordwth_payment_methodSearchObj = createSearch({
                type: "customrecordwth_payment_method",
                filters:
                    [
                    ],
                columns: columns
            });
            // var searchResultCount = customrecordwth_payment_methodSearchObj.runPaged().count;
            // log.debug("customrecordwth_payment_methodSearchObj result count", searchResultCount);
            // customrecordwth_payment_methodSearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            customrecordwth_payment_methodSearchObj.id = "customsearchwth_integration_paymentmetho";
            customrecordwth_payment_methodSearchObj.title = "[WTH] - Payment Method";
            customrecordwth_payment_methodSearchObj.isPublic = true;
            var newSearchId = customrecordwth_payment_methodSearchObj.save();

            log.debug("newSearchId", newSearchId)

            //SS

            var rawColumns =
                [
                    safeCreateColumn({ name: "custrecordwth_terms_id", label: "[WTH] - Terms ID" }),
                    safeCreateColumn({ name: "custrecordwth_terms_name", label: "[WTH] - Terms Name" })
                ]

            // qui filtri i null
            var columns = rawColumns.filter(function (c) { return c !== null; });

            var customrecordwht_termsSearchObj = createSearch({
                type: "customrecordwht_terms",
                filters:
                    [
                    ],
                columns: columns
            });
            // var searchResultCount = customrecordwht_termsSearchObj.runPaged().count;
            // log.debug("customrecordwht_termsSearchObj result count", searchResultCount);
            // customrecordwht_termsSearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            customrecordwht_termsSearchObj.id = "customsearchwth_integration_terms";
            customrecordwht_termsSearchObj.title = "[WTH] - Terms";
            customrecordwht_termsSearchObj.isPublic = true;
            var newSearchId = customrecordwht_termsSearchObj.save();

            log.debug("newSearchId", newSearchId)

            //SS

            var rawColumns =
                [
                    safeCreateColumn({ name: "internalid", label: "Internal ID" }),
                    safeCreateColumn({ name: "isperson", label: "Is Individual" }),
                    safeCreateColumn({ name: "companyname", label: "Company Name" }),
                    safeCreateColumn({ name: "email", label: "Email" }),
                    safeCreateColumn({ name: "subsidiary", label: "Primary Subsidiary" }),
                    safeCreateColumn({ name: "vatregnumber", label: "Tax Number" }),
                    safeCreateColumn({ name: "custentity_nexil_fiscal_code", label: "[NExIL] Fiscal Code" }),
                    safeCreateColumn({ name: "terms", label: "Terms" }),
                    safeCreateColumn({ name: "custentity_nexil_payment_method", label: "[NExIL] Payment Method" }),
                    safeCreateColumn({ name: "payablesaccount", label: "Default Payables Account" }),
                    safeCreateColumn({ name: "expenseaccount", label: "Default Expense Account" }),
                    safeCreateColumn({ name: "city", label: "City" }),
                    safeCreateColumn({ name: "state", label: "State/Province" }),
                    safeCreateColumn({ name: "country", label: "Country" }),
                    safeCreateColumn({ name: "address1", label: "Address 1" }),
                    safeCreateColumn({
                        name: "custrecordxxns_vendor_tax_code",
                        join: "CUSTRECORDXXXNS_VENDORNAME",
                        label: "Tax Code Vendor"
                    }),
                    safeCreateColumn({
                        name: "custrecord_nexil_numbflow_def",
                        join: "CUSTRECORD_NEXIL_NUMBFLOW_VEND",
                        label: "[NExIL] Default Numbering Flow"
                    }),
                    safeCreateColumn({
                        name: "custrecord_nexil_numbflow_subs",
                        join: "CUSTRECORD_NEXIL_NUMBFLOW_VEND",
                        label: "[NExIL] Subsidiary"
                    }),
                    safeCreateColumn({
                        name: "custrecord_nexil_numbflow_vend",
                        join: "CUSTRECORD_NEXIL_NUMBFLOW_VEND",
                        label: "[NExIL] Vendor Numbering Flow"
                    }),
                    // safeCreateColumn({ name: "custentity_2663_payment_method", label: "EFT Bill Payment" })//TODO
                ]

            // qui filtri i null
            var columns = rawColumns.filter(function (c) { return c !== null; });

            var vendorSearchObj = createSearch({
                type: "vendor",
                filters:
                    [
                    ],
                columns: columns
            });
            // var searchResultCount = vendorSearchObj.runPaged().count;
            // log.debug("vendorSearchObj result count", searchResultCount);
            // vendorSearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            vendorSearchObj.id = "customsearchwth_integration_vendor_put";
            vendorSearchObj.title = "WTH - Vendor PUT";
            vendorSearchObj.isPublic = true;
            var newSearchId = vendorSearchObj.save();

            log.debug("newSearchId", newSearchId)

            //SS
            // var vendorbillSearchObj = createSearch({
            //     type: "vendorbill",
            //     //settings: [{ "name": "consolidationtype", "value": "ACCTTYPE" }, { "name": "includeperiodendtransactions", "value": "F" }],
            //     filters:
            //         [
            //             ["type", "anyof", "VendBill"],
            //             "AND",
            //             ["customgl", "is", "F"],
            //             "AND",
            //             ["taxline", "is", "F"],
            //             "AND",
            //             ["mainline", "is", "F"]
            //         ],
            //     columns:
            //         [
            //             safeCreateColumn({ name: "entity", label: "Vendor" }),
            //             safeCreateColumn({ name: "trandate", label: "Date" }),
            //             safeCreateColumn({ name: "subsidiary", label: "Subsidiary" }),
            //             safeCreateColumn({ name: "location", label: "Location" }),
            //             safeCreateColumn({ name: "memomain", label: "Memo (Main)" }),
            //             safeCreateColumn({ name: "custbody_nexil_numb_flowref", label: "[NExIL] Numbering Flow" }),
            //             safeCreateColumn({ name: "custbody_nexil_numb_ftxref", label: "[NExIL] Numbering Flow Transaction" }),
            //             safeCreateColumn({ name: "custbody_nexil_numb_seqref", label: "[NExIL] Numbering Sequence" }),
            //             safeCreateColumn({ name: "custbody_nexil_eleinv_doctype", label: "[NExIL] Document Type" }),
            //             safeCreateColumn({ name: "custbody_nexil_numb_vendorbillrefdate", label: "[NExIL] Vendor Bill Reference Date" }),
            //             safeCreateColumn({ name: "custbody_nexil_numb_vendorbillrefnum", label: "[NExIL] Vendor Bill Reference Number" }),
            //             safeCreateColumn({ name: "currency", label: "Currency" }),
            //             safeCreateColumn({ name: "exchangerate", label: "Exchange Rate" }),
            //             safeCreateColumn({ name: "department", label: "Department" }),
            //             safeCreateColumn({ name: "account", label: "Account" }),
            //             safeCreateColumn({ name: "memo", label: "Memo" }),
            //             safeCreateColumn({ name: "taxcode", label: "Tax Item" }),
            //             safeCreateColumn({ name: "netamountnotax", label: "imponibile" }),
            //             safeCreateColumn({ name: "total", label: "Amount (Transaction Total)" }),
            //             safeCreateColumn({ name: "item", label: "Item" }),
            //             safeCreateColumn({ name: "quantity", label: "Quantity" }),
            //             // safeCreateColumn({ name: "unit", label: "Units" }),
            //             safeCreateColumn({ name: "terms", label: "Terms" }),
            //             safeCreateColumn({ name: "custbody_nexil_payment_method", label: "[NExIL] Payment Method" })
            //         ]
            // });
            // // var searchResultCount = vendorbillSearchObj.runPaged().count;
            // // log.debug("vendorbillSearchObj result count", searchResultCount);
            // // vendorbillSearchObj.run().each(function (result) {
            // //     // .run().each has a limit of 4,000 results
            // //     return true;
            // // });


            // vendorbillSearchObj.id = "customsearchxxns_bill_put_esempio";
            // vendorbillSearchObj.title = "BILL - PUT";
            // vendorbillSearchObj.isPublic = true;
            // var newSearchId = vendorbillSearchObj.save();

            // log.debug("newSearchId", newSearchId)

            //SS

            var rawColumns =
                [
                    safeCreateColumn({ name: "custrecordwth_name", label: "WTH - Name" }),
                    safeCreateColumn({ name: "custrecordwth_level", label: "WTH - Level" }),
                    safeCreateColumn({ name: "custrecordwth_internalid", label: "WTH - Internal ID" }),
                    safeCreateColumn({ name: "custrecordwth_active", label: "WTH - Active " }),
                    safeCreateColumn({ name: "custrecordwth_js", label: "WTH - JS" })
                ]

            // qui filtri i null
            var columns = rawColumns.filter(function (c) { return c !== null; });

            var customrecordwth_setupSearchObj = createSearch({
                type: "customrecordwth_setup",
                filters:
                    [
                        ["custrecordwth_active", "is", "T"]
                    ],
                columns: columns
            });


            customrecordwth_setupSearchObj.id = "customsearchwth_setup";
            customrecordwth_setupSearchObj.title = " [WTH] - SET UP";
            customrecordwth_setupSearchObj.isPublic = true;
            var newSearchId = customrecordwth_setupSearchObj.save();

            log.debug("newSearchId", newSearchId)


            //SS

            var rawColumns =
                [
                    safeCreateColumn({ name: "internalid", label: "Internal ID" }),
                    safeCreateColumn({ name: "trandate", label: "Date" }),
                    safeCreateColumn({ name: "amount", label: "Amount" }),
                    safeCreateColumn({ name: "entity", label: "Name" }),
                    safeCreateColumn({ name: "subsidiary", label: "Subsidiary" }),
                    safeCreateColumn({ name: "location", label: "Location" }),
                    safeCreateColumn({ name: "custbodyxxns_rif_bill", label: "Rif Bill " })
                ]

            // qui filtri i null
            var columns = rawColumns.filter(function (c) { return c !== null; });

            var journalentrySearchObj = createSearch({
                type: "journalentry",
                //settings: [{ "name": "consolidationtype", "value": "ACCTTYPE" }, { "name": "includeperiodendtransactions", "value": "F" }],
                filters:
                    [
                        ["type", "anyof", "Journal"],
                        "AND",
                        ["accounttype", "anyof", "AcctPay"],
                        "AND",
                        ["custbodyxxns_scrittura_applicata", "is", "F"],
                        "AND",
                        ["internalid", "anyof", "71211"]
                    ],
                columns: columns
            });
            // var searchResultCount = journalentrySearchObj.runPaged().count;
            // log.debug("journalentrySearchObj result count", searchResultCount);
            // journalentrySearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            journalentrySearchObj.id = "customsearchxxns_associa_journal_bill";
            journalentrySearchObj.title = "XXNS - Associa journal a bill Soldo";
            journalentrySearchObj.isPublic = true;
            var newSearchId = journalentrySearchObj.save();

            log.debug("newSearchId", newSearchId)






        }

        /**
         * Defines the function that is executed before a bundle in a target account is updated.
         * @param {Object} params
         * @param {number} params.fromVersion - Version of the bundle currently installed
         * @param {number} params.toVersion - New version of the bundle being installed
         * @since 2016.1
         */
        const beforeUpdate = (params) => {

        }

        /**
         * Defines the function that is executed after a bundle in a target account is updated.
         * @param {Object} params
         * @param {number} params.fromVersion - Version of the bundle currently installed
         * @param {number} params.toVersion - New version of the bundle being installed
         * @since 2016.1
         */
        const afterUpdate = (params) => {

        }

        /**
         * Defines the function that is executed before a bundle is uninstalled from a target account.
         * @param {Object} params
         * @param {number} params.version - Version of the bundle being uninstalled
         * @since 2016.1
         */
        const beforeUninstall = (params) => {

        }

        return { beforeInstall, afterInstall, beforeUpdate, afterUpdate, beforeUninstall }

    });
