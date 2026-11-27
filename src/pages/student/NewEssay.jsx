import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import { Modal, Msg } from "../../components/ui";

export default function NewEssay({ onClose }) {
  const nav = useNavigate();
  const [title, setTitle] = useState("");
  const [task, setTask] = useState("");
  const [msg, setMsg] = useState(null);
  const submit = async (e) => {
    e.preventDefault();
    const { data, error } = await supabase.rpc("pm_new_essay", { p_title: title, p_instructions: task });
    if (error) return setMsg({ type: "err", text: error.message });
    nav(`/diak/feladat/${data}`);
  };
  return (
    <Modal title="Új esszé" onClose={onClose}>
      <form onSubmit={submit} className="stack">
        <div><label htmlFor="ne-t">Cím</label><input id="ne-t" className="input" required placeholder="pl. Érvelés – a közösségi média" value={title} onChange={(e) => setTitle(e.target.value)} /></div>
        <div><label htmlFor="ne-f">Feladat szövege</label><textarea id="ne-f" className="textarea" placeholder="Másold be a feladatot, pl. egy korábbi érettségiből." value={task} onChange={(e) => setTask(e.target.value)} /></div>
        <button className="btn btn-primary btn-block">Írás megkezdése</button>
        <Msg msg={msg} />
      </form>
    </Modal>
  );
}
