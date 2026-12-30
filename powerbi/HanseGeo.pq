let
    Source = Csv.Document(Web.Contents("http://127.0.0.1:5188/api/export.csv"),
        [Delimiter=";", Encoding=65001, QuoteStyle=QuoteStyle.Csv]),
    Headers = Table.PromoteHeaders(Source, [PromoteAllScalars=true]),
    Types = Table.TransformColumnTypes(Headers,{
        {"Jahr",Int64.Type},{"Monat",Int64.Type},{"Wochentag",Int64.Type},{"Stunde",Int64.Type},
        {"Bezirk",type text},{"Stadtteil",type text},{"Kennung",type text},
        {"Kategorie",Int64.Type},{"Licht",Int64.Type},{"Rad",Int64.Type},{"Pkw",Int64.Type},
        {"Fuss",Int64.Type},{"Krad",Int64.Type},{"Gkfz",Int64.Type},{"Sonstige",Int64.Type},
        {"Lon",type number},{"Lat",type number}}, "en-US"),
    MonthStart = Table.AddColumn(Types, "Monatsbeginn", each #date([Jahr],[Monat],1), type date)
in
    MonthStart
