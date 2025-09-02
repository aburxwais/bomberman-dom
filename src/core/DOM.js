export function createElement(tag, attrs = {}, ...children) {
    if (typeof tag !== "string") {
        throw new Error(`Invalid tag name: ${tag}`);
    }
    const el = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) {
        if (key.startsWith("on") && typeof value === "function") {
            el.addEventListener(key.slice(2).toLowerCase(), value);
        }
        else if (key === "style" && typeof value === "object" && value !== null) {
            Object.assign(el.style, value);
        }
        else if (key === "value" && (tag === "textarea" || tag === "input")) {
            el.value = String(value);
        }
        else if (key === "className" || key === "class") {
            if (value)
                el.setAttribute("class", String(value));
        }
        else if (typeof value === "boolean") {
            if (value)
                el.setAttribute(key, "");
        }
        else if (value != null) {
            el.setAttribute(key, String(value));
        }
    }
    const appendChild = (child) => {
        if (Array.isArray(child)) {
            child.forEach(appendChild);
        }
        else if (child instanceof Node) {
            el.appendChild(child);
        }
        else if (typeof child === "string" || typeof child === "number") {
            el.appendChild(document.createTextNode(String(child)));
        }
        // null and undefined children are ignored
    };
    children.forEach(appendChild);
    return el;
}
