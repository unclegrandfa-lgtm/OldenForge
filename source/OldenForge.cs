using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.Net;
using System.Collections;
using System.Text;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

internal sealed class ForgeWindow : Form
{
    private WebView2 view;
    private readonly JavaScriptSerializer json = new JavaScriptSerializer { MaxJsonLength = 64000000, RecursionLimit = 200 };
    private readonly string appFolder = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "app");
    private const string Origin = "https://oldenforge.local/";
    public ForgeWindow()
    {
        Text = "OldenForge 1.12.6 — Мастерская героя";
        StartPosition = FormStartPosition.CenterScreen;
        Size = new Size(1250, 1300);
        MinimumSize = new Size(800, 620);
        BackColor = Color.FromArgb(14, 21, 33);
        AutoScaleMode = AutoScaleMode.Dpi;
        try { Icon = new Icon(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "forge.ico")); } catch { }
        view = new WebView2 { Dock = DockStyle.Fill, DefaultBackgroundColor = BackColor };
        Controls.Add(view);
        Shown += async delegate { await Initialize(); };
        FormClosed += delegate { view.Dispose(); };
    }
    private async Task Initialize()
    {
        try
        {
            if (!File.Exists(Path.Combine(appFolder, "index.html")))
                throw new FileNotFoundException("Не найдена папка app. Распакуйте весь архив, а затем запустите OldenForge.exe.");
            string dataFolder = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "OldenForge", "WebView");
            var environment = await CoreWebView2Environment.CreateAsync(null, dataFolder);
            await view.EnsureCoreWebView2Async(environment);
            view.CoreWebView2.Settings.IsStatusBarEnabled = false;
            view.CoreWebView2.Settings.AreDefaultContextMenusEnabled = false;
            view.CoreWebView2.Settings.IsZoomControlEnabled = true;
            view.CoreWebView2.Settings.AreDevToolsEnabled = false;
            view.CoreWebView2.Settings.AreHostObjectsAllowed = false;
            view.CoreWebView2.Settings.IsPasswordAutosaveEnabled = false;
            view.CoreWebView2.Settings.IsGeneralAutofillEnabled = false;
            view.CoreWebView2.PermissionRequested += (sender, e) => e.State = CoreWebView2PermissionState.Deny;
            view.CoreWebView2.DownloadStarting += (sender, e) => e.Cancel = true;
            view.CoreWebView2.SetVirtualHostNameToFolderMapping("oldenforge.local", appFolder, CoreWebView2HostResourceAccessKind.DenyCors);
            view.CoreWebView2.WebMessageReceived += ReceiveMessage;
            view.CoreWebView2.NewWindowRequested += delegate(object sender, CoreWebView2NewWindowRequestedEventArgs e)
            {
                e.Handled = true;
                if (e.IsUserInitiated) OpenExternal(e.Uri);
            };
            view.CoreWebView2.NavigationStarting += delegate(object sender, CoreWebView2NavigationStartingEventArgs e)
            {
                if (!IsInterface(e.Uri)) { e.Cancel = true; }
            };
            view.Source = new Uri(Origin + "index.html");
        }
        catch (Exception ex)
        {
            string message = "Не удалось открыть интерфейс.\n\n" + ex.Message + "\n\nДля Windows-окна нужен Microsoft Edge WebView2 Runtime. Он обычно уже установлен в Windows 10/11.\n\nМожно открыть app/index.html в обычном браузере. Открыть браузерную версию сейчас?";
            if (MessageBox.Show(this, message, "OldenForge", MessageBoxButtons.YesNo, MessageBoxIcon.Information) == DialogResult.Yes)
            {
                try { Process.Start(new ProcessStartInfo(Path.Combine(appFolder, "index.html")) { UseShellExecute = true }); } catch { }
            }
            Close();
        }
    }
    private static bool IsInterface(string address)
    {
        return address != null && address.Split('#')[0] == Origin + "index.html";
    }

    private void OpenExternal(string address)
    {
        Uri uri;
        if (Uri.TryCreate(address, UriKind.Absolute, out uri) &&
            (address == "https://www.oldenera.gg/database" ||
             address == "https://olden-era.gameatlas.games/classes/" ||
             address == "https://steamcommunity.com/games/3105440/announcements/detail/696528162820981235" ||
             System.Text.RegularExpressions.Regex.IsMatch(address, @"\Ahttps://boosty\.to/[a-zA-Z0-9_][a-zA-Z0-9_.-]*(?:/donate)?/?\z")))
            Process.Start(new ProcessStartInfo(uri.AbsoluteUri) { UseShellExecute = true });
    }
    private void Notify(string message)
    {
        view.CoreWebView2.PostWebMessageAsJson(json.Serialize(new { action = "toast", text = message }));
    }
    private bool english;
    private async void ReceiveMessage(object sender, CoreWebView2WebMessageReceivedEventArgs e)
    {
        if (!IsInterface(e.Source)) return;
        try
        {
            string payload = e.WebMessageAsJson;
            if (payload.Length > 4200000) throw new InvalidDataException("Слишком большое сообщение.");
            var data = json.Deserialize<Dictionary<string, object>>(payload);
            string action = data.ContainsKey("action") ? Convert.ToString(data["action"]) : "";
            if (action == "language")
            {
                english = data.ContainsKey("language") && Convert.ToString(data["language"]) == "en";
                Text = "OldenForge 1.12.6 — " + (english ? "Hero Workshop" : "Мастерская героя");
                return;
            }
            if (action == "checkUpdate")
            {
                try
                {
                    ServicePointManager.SecurityProtocol |= SecurityProtocolType.Tls12;
                    using (var client = new UpdateClient())
                    {
                        client.Headers[HttpRequestHeader.UserAgent] = "OldenForge/1.12.6";
                        string response;
                        using (var stream = await client.OpenReadTaskAsync(new Uri("https://olden-era.gameatlas.games/content/olden-era/v1/manifest.json")))
                        using (var bytes = new MemoryStream())
                        {
                            var buffer = new byte[16384];
                            int n;
                            while ((n = await stream.ReadAsync(buffer, 0, buffer.Length)) != 0)
                            {
                                if (bytes.Length + n > 2000000) throw new InvalidDataException("Ответ сервера слишком большой.");
                                bytes.Write(buffer, 0, n);
                            }
                            response = Encoding.UTF8.GetString(bytes.ToArray());
                        }
                        var manifest = json.Deserialize<Dictionary<string, object>>(response);
                        var game = manifest["game"] as Dictionary<string, object>;
                        if (game == null || !game.ContainsKey("steam_build_id") || !game.ContainsKey("game_version")) throw new InvalidDataException("Источник изменил формат версии.");
                        string latest = Convert.ToString(game["steam_build_id"]), patch = Convert.ToString(game["game_version"]);
                        string local = Convert.ToString(data["build"]);
                        long latestNumber, localNumber;
                        if (!long.TryParse(latest, out latestNumber) || !System.Text.RegularExpressions.Regex.IsMatch(patch, @"\A[0-9A-Za-z._-]{1,48}\z")) throw new InvalidDataException("Неверная версия.");
                        bool current = latest == local;
                        string text = english ? ((current ? "Up to date · " : "New data available · ") + patch + ", build " + latest + ".") : current ? "По опубликованной базе Game Atlas у вас актуальные данные: патч " + patch + ", сборка " + latest + "." :
                            long.TryParse(latest, out latestNumber) && long.TryParse(local, out localNumber) && latestNumber < localNumber ? "Установленная база новее опубликованной в Game Atlas. Локальная сборка: " + local + "; источник: " + latest + "." :
                            "В источнике опубликован другой патч: " + patch + ", сборка " + latest + ". Установите совместимый пакет OldenForge для этой версии. Автоматический источник пакетов приложения пока не настроен.";
                        view.CoreWebView2.PostWebMessageAsJson(json.Serialize(new { action = "updateStatus", text = text }));
                    }
                }
                catch (Exception ex) { view.CoreWebView2.PostWebMessageAsJson(json.Serialize(new { action = "updateStatus", text = english ? "Could not check the patch. Local data remains available." : "Проверить патч не удалось: " + ex.Message + " Локальная база продолжает работать." })); }
                return;
            }
            if (action == "installDataPackage")
            {
                using (var dialog = new OpenFileDialog { Filter = (english ? "Data pack " : "Пакет данных ") + "OldenForge (*.oldenforge-data.json)|*.oldenforge-data.json|JSON (*.json)|*.json", Multiselect = false, CheckFileExists = true })
                    if (dialog.ShowDialog(this) == DialogResult.OK)
                    {
                        if (new FileInfo(dialog.FileName).Length > 64000000) throw new InvalidDataException("Пакет данных слишком большой.");
                        byte[] bytes = File.ReadAllBytes(dialog.FileName);
                        using (var sha = System.Security.Cryptography.SHA256.Create())
                        {
                            string digest = BitConverter.ToString(sha.ComputeHash(bytes)).Replace("-", "").ToLowerInvariant();
                            if (digest != "fe0a0fa7e32c30a815f1fbf3168b0c6e8dff668e8b32d1ca6c6dc0e531b44099")
                                throw new InvalidDataException(english ? "Unverified pack. Use the data pack shipped with this release." : "Непроверенный пакет. Выберите пакет данных из этой версии OldenForge.");
                        }
                        var package = json.Deserialize<Dictionary<string, object>>(Encoding.UTF8.GetString(bytes));
                        string script = PrepareDataUpdate(package);
                        string destination = Path.Combine(appFolder, "data-update.js"), temporary = destination + ".tmp", backup = destination + ".previous";
                        File.WriteAllText(temporary, script, new UTF8Encoding(false));
                        if (File.Exists(destination)) File.Replace(temporary, destination, backup); else File.Move(temporary, destination);
                        view.CoreWebView2.Reload();
                    }
                return;
            }
            if (action == "export")
            {
                string text = Convert.ToString(data["text"]);
                if (text.Length > 2000000) throw new InvalidDataException("Слишком большой файл сценария.");
                string name = Path.GetFileName(Convert.ToString(data["name"]));
                using (var dialog = new SaveFileDialog { Filter = (english ? "Scenario " : "Сценарий ") + "OldenForge (*.json)|*.json", FileName = name, DefaultExt = "json", AddExtension = true, OverwritePrompt = true })
                    if (dialog.ShowDialog(this) == DialogResult.OK)
                    {
                        if (!String.Equals(Path.GetExtension(dialog.FileName), ".json", StringComparison.OrdinalIgnoreCase) || dialog.FileName.IndexOf(':', 2) >= 0)
                            throw new InvalidDataException("Выберите файл .json");
                        File.WriteAllText(dialog.FileName, text, new UTF8Encoding(false));
                        Notify("Сборка сохранена в файл.");
                    }
            }
            if (action == "import")
            {
                using (var dialog = new OpenFileDialog { Filter = (english ? "Scenario " : "Сценарий ") + "OldenForge (*.json)|*.json", Multiselect = false, CheckFileExists = true })
                    if (dialog.ShowDialog(this) == DialogResult.OK)
                    {
                        if (new FileInfo(dialog.FileName).Length > 2000000) throw new InvalidDataException("Файл слишком большой.");
                        string text = File.ReadAllText(dialog.FileName, Encoding.UTF8);
                        view.CoreWebView2.PostWebMessageAsJson(json.Serialize(new { action = "import", text = text }));
                    }
            }
        }
        catch (Exception ex) { Notify("Ошибка файла: " + ex.Message); }
    }
    private string PrepareDataUpdate(Dictionary<string, object> package)
    {
        if (package == null || !package.ContainsKey("format") || Convert.ToString(package["format"]) != "oldenforge-data" || !package.ContainsKey("schema") || Convert.ToString(package["schema"]) != "1" || !package.ContainsKey("engine") || (Convert.ToString(package["engine"]) != "1.3" && Convert.ToString(package["engine"]) != "1.4" && Convert.ToString(package["engine"]) != "1.5" && Convert.ToString(package["engine"]) != "1.6" && Convert.ToString(package["engine"]) != "1.7" && Convert.ToString(package["engine"]) != "1.8" && Convert.ToString(package["engine"]) != "1.9" && Convert.ToString(package["engine"]) != "1.10" && Convert.ToString(package["engine"]) != "1.11" && Convert.ToString(package["engine"]) != "1.12"))
            throw new InvalidDataException("Нужен совместимый пакет данных OldenForge для движка 1.3 / 1.4 / 1.5 / 1.6 / 1.7 / 1.8 / 1.9 / 1.10 / 1.11 / 1.12. Файл сценария сюда не подходит.");
        var db = package.ContainsKey("database") ? package["database"] as Dictionary<string, object> : null;
        var mechanics = package.ContainsKey("mechanics") ? package["mechanics"] as Dictionary<string, object> : null;
        if (db == null || mechanics == null) throw new InvalidDataException("В пакете нет базы или механик.");
        foreach (string field in new[] { "units", "heroes", "spells", "artifacts", "skills", "sets", "talents", "classes", "advancement" })
        {
            var items = db.ContainsKey(field) ? db[field] as IList : null;
            if (items == null || items.Count == 0 || items.Count > 50000) throw new InvalidDataException("Некорректный раздел пакета: " + field);
            if (field == "advancement") continue;
            var seen = new HashSet<string>();
            foreach (var item in items)
            {
                var row = item as Dictionary<string, object>;
                string idKey = field == "sets" ? "id" : "slug";
                if (row == null || !row.ContainsKey(idKey) || !seen.Add(Convert.ToString(row[idKey])) || !row.ContainsKey("name")) throw new InvalidDataException("Неверные записи: " + field);
                string id = Convert.ToString(row[idKey]);
                if (id.Length == 0 || id.Length > 150 || System.Text.RegularExpressions.Regex.IsMatch(id, @"[^a-zA-Z0-9_\-]")) throw new InvalidDataException("Неверный идентификатор: " + field);
                if (field == "units")
                {
                    foreach (string number in new[] { "attack", "defence", "hp", "damageMin", "damageMax", "tier", "speed", "initiative" }) RequireNumber(row, number, field);
                    if (Convert.ToDouble(row["hp"]) < 1 || Convert.ToDouble(row["damageMax"]) < Convert.ToDouble(row["damageMin"])) throw new InvalidDataException("Неверные характеристики существа: " + id);
                    RequireList(row, "powers", field); RequireList(row, "abilities", field);
                }
                if (field == "heroes") { RequireList(row, "skills", field); foreach (string stat in new[] { "attack", "defence", "spellPower", "intelligence" }) RequireNumber(row, stat, field); }
                if (field == "skills")
                {
                    foreach (string part in new[] { "ranks", "perks", "rawLevels", "rawPerks" }) RequireList(row, part, field);
                    if (!row.ContainsKey("chances") || !(row["chances"] is Dictionary<string, object>)) throw new InvalidDataException("Нет таблицы вероятностей навыка: " + id);
                }
                if (field == "sets") RequireList(row, "tiers", field);
            }
        }
        var meta = db.ContainsKey("meta") ? db["meta"] as Dictionary<string, object> : null;
        if (meta == null || !meta.ContainsKey("build") || !mechanics.ContainsKey("build") || Convert.ToString(meta["build"]) != Convert.ToString(mechanics["build"])) throw new InvalidDataException("Версии базы и механик не совпадают.");
        var units = mechanics.ContainsKey("units") ? mechanics["units"] as Dictionary<string, object> : null;
        var artifacts = mechanics.ContainsKey("artifacts") ? mechanics["artifacts"] as Dictionary<string, object> : null;
        if (units == null || artifacts == null || !mechanics.ContainsKey("laws") || !mechanics.ContainsKey("sets") || !mechanics.ContainsKey("formulas")) throw new InvalidDataException("Неполная база механик.");
        foreach (Dictionary<string, object> row in (IList)db["units"]) if (!units.ContainsKey(Convert.ToString(row["slug"]))) throw new InvalidDataException("Нет механик существа: " + row["slug"]);
        foreach (Dictionary<string, object> row in (IList)db["artifacts"]) if (!artifacts.ContainsKey(Convert.ToString(row["slug"]))) throw new InvalidDataException("Нет механик артефакта: " + row["slug"]);
        return "window.DB=" + json.Serialize(db).Replace("\u2028", "\\u2028").Replace("\u2029", "\\u2029") + ";\nwindow.MECHANICS=" + json.Serialize(mechanics).Replace("\u2028", "\\u2028").Replace("\u2029", "\\u2029") + ";\nDB.mechanics=MECHANICS;DB.laws=MECHANICS.laws;\n";
    }
    private static void RequireList(Dictionary<string, object> row, string key, string section)
    {
        if (!row.ContainsKey(key) || !(row[key] is IList)) throw new InvalidDataException("Нет списка " + key + " в разделе " + section);
    }
    private static void RequireNumber(Dictionary<string, object> row, string key, string section)
    {
        double value;
        if (!row.ContainsKey(key) || !double.TryParse(Convert.ToString(row[key], System.Globalization.CultureInfo.InvariantCulture), System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out value) || double.IsNaN(value) || double.IsInfinity(value)) throw new InvalidDataException("Неверное число " + key + " в разделе " + section);
    }
    private sealed class UpdateClient : WebClient
    {
        protected override WebRequest GetWebRequest(Uri address)
        {
            WebRequest request = base.GetWebRequest(address); request.Timeout = 12000;
            ((HttpWebRequest)request).AllowAutoRedirect = false;
            return request;
        }
    }
    [STAThread]
    public static void Main(string[] args)
    {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new ForgeWindow());
    }
}
