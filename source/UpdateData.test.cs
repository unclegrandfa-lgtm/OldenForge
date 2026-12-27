using System;
using System.IO;
using System.Reflection;
using System.Collections;
using System.Collections.Generic;
using System.Runtime.Serialization;
using System.Web.Script.Serialization;
internal static class UpdateDataTests
{
    private static JavaScriptSerializer serializer = new JavaScriptSerializer { MaxJsonLength = 64000000, RecursionLimit = 200 };
    private static object host;
    private static MethodInfo prepare;
    private static string packet;
    private static int passed;
    private static Dictionary<string, object> Fresh() { return serializer.Deserialize<Dictionary<string, object>>(packet); }
    private static Dictionary<string, object> Db(Dictionary<string, object> p) { return (Dictionary<string, object>)p["database"]; }
    private static void Reject(string name, Action<Dictionary<string, object>> change)
    {
        var data = Fresh(); change(data);
        try { prepare.Invoke(host, new object[] { data }); throw new Exception("Accepted invalid package: " + name); }
        catch (TargetInvocationException ex) { if (!(ex.InnerException is InvalidDataException)) throw; }
        passed++; Console.WriteLine("PASS: " + name);
    }
    public static void Main(string[] args)
    {
        var assembly = Assembly.LoadFrom(Path.GetFullPath(args[0])); var type = assembly.GetType("ForgeWindow");
        host = FormatterServices.GetUninitializedObject(type);
        type.GetField("json", BindingFlags.Instance | BindingFlags.NonPublic).SetValue(host, serializer);
        prepare = type.GetMethod("PrepareDataUpdate", BindingFlags.Instance | BindingFlags.NonPublic);
        packet = File.ReadAllText(args[1]);
        string script = (string)prepare.Invoke(host, new object[] { Fresh() });
        if (!script.StartsWith("window.DB=") || !script.Contains("window.MECHANICS=") || !script.Contains("DB.laws=MECHANICS.laws")) throw new Exception("Invalid installed script");
        if (args.Length > 2) File.WriteAllText(args[2], script, new System.Text.UTF8Encoding(false));
        passed++; Console.WriteLine("PASS: valid fully enriched package produces data-only JavaScript");
        Reject("wrong engine version", p => p["engine"] = "1.2");
        Reject("scenario file is not a data package", p => p["format"] = "scenario");
        Reject("mismatched game builds", p => ((Dictionary<string, object>)p["mechanics"])["build"] = "0");
        Reject("duplicate creature IDs", p => { var rows = (IList)Db(p)["units"]; rows.Add(rows[0]); });
        Reject("missing creature mechanics", p => ((Dictionary<string, object>)((Dictionary<string, object>)p["mechanics"])["units"]).Clear());
        Reject("missing perk mechanics", p => ((Dictionary<string, object>)((IList)Db(p)["skills"])[0]).Remove("rawPerks"));
        Reject("invalid creature health", p => ((Dictionary<string, object>)((IList)Db(p)["units"])[0])["hp"] = 0);
        Console.WriteLine("Passed " + passed + " native package checks.");
    }
}
