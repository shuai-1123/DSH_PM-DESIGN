import {installHarnessBridge} from '../../../../../src/bridge';
installHarnessBridge();
import {ReviewWindowPage} from './pages/ReviewWindowPage';
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { App } from "./App";
import { AuthProvider } from "./auth";
import "./styles.css";

const root=ReactDOM.createRoot(document.getElementById("root")!);
async function renderApp(){
 if(window.location.pathname==='/review-window'&&window.pmDesignDesktop?.getReviewWindowContext){
  try{
   const context=await window.pmDesignDesktop.getReviewWindowContext();
   for(const key of ['pm-design-session-edition','pm-design-team-data-session']){const value=context.session?.[key];if(value===undefined)sessionStorage.removeItem(key);else sessionStorage.setItem(key,value);}
   root.render(<React.StrictMode><ReviewWindowPage initialContext={context}/></React.StrictMode>);
  }catch{root.render(<div role="alert" style={{padding:32}}>无法读取评审材料，请关闭窗口后重新进入。</div>);}
  return;
 }
 root.render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
);

}
void renderApp();
