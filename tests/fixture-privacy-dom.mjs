// Minimal DOM fixture for the independent privacy panel in app-render tests.
// Preserve each test's existing product/editor/draft and accessibility stubs.
export function installPrivacyDom(doc){
  const mounted=new Map();
  const originalGet=doc.getElementById?.bind(doc);
  const originalCreate=doc.createElement?.bind(doc);
  const originalAppend=doc.body?.append?.bind(doc.body);
  const element=(tag)=>{
    const children=[];
    const el={tagName:tag.toUpperCase(),classList:{toggle(){}},parentElement:null,id:'',innerHTML:'',textContent:'',
      append(...nodes){children.push(...nodes);},
      querySelector(selector){if(selector==='details'){return details;}return null;},
      focus(){}
    };
    const details={append(...nodes){children.push(...nodes);}};
    return el;
  };
  const originalQuery=doc.querySelector?.bind(doc);
  const entry=element('main');
  entry.append=(...nodes)=>{for(const node of nodes){if(node.id)mounted.set(node.id,node);node.parentElement=entry;}};
  doc.querySelector=selector=>selector==='.dhas-entry'?entry:originalQuery?.(selector)??null;
  doc.getElementById=id=>mounted.get(id)??originalGet?.(id)??null;
  doc.createElement=tag=>['aside','p'].includes(tag)?element(tag):originalCreate?.(tag)??element(tag);
  doc.body??={};
  doc.body.append=(...nodes)=>{for(const node of nodes){if(node.id)mounted.set(node.id,node);node.parentElement=doc.body;}originalAppend?.(...nodes);};
  // The DOM-only tests intentionally use reduced motion; animation has its own tests.
  if(globalThis.window && !window.matchMedia) window.matchMedia=()=>({matches:true});
  return doc;
}
