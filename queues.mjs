export const roleNames = {tank:'Tank', damage:'DPS', support:'Support'};

export const queues = {
 '5v5': {label:'5v5 Role Queue', size:5, roles:['tank','damage','damage','support','support'], limits:{tank:1,damage:2,support:2}, official:true},
 '6v6-role': {label:'6v6 Role Queue · 2-2-2', size:6, roles:['tank','tank','damage','damage','support','support'], limits:{tank:2,damage:2,support:2}, official:false},
 '6v6-open': {label:'6v6 Competitive · Open Queue', size:6, roles:Array(6).fill(null), limits:{tank:2,damage:6,support:6}, official:false}
};

export function queueRules(queue){
 return Object.hasOwn(queues,queue)?queues[queue]:queues['5v5'];
}

export function slotLabel(queue,index){
 const {roles,limits}=queueRules(queue);
 const role=roles[index];
 if(!role)return 'Enemy '+(index+1);
 const number=roles.slice(0,index+1).filter(value=>value===role).length;
 return roleNames[role]+(limits[role]>1?' '+number:'');
}
