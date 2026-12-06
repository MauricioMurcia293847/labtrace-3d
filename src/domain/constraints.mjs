export function deletionConflict(entity,count){
 if(count===0)return null;
 if(entity==='equipos')return 'El equipo tiene incidencias asociadas.';
 if(entity==='incidencias')return 'La incidencia tiene soluciones vinculadas.';
 return null;
}
export function solutionReferenceValid(incident){return incident!==null&&incident!==undefined&&incident.estado==='resuelta';}
