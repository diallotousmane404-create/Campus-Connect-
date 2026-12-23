-- Référentiels obligatoires (filières, niveaux, semestres, types). À exécuter après schema.sql.
-- Les matières et les documents se créent ensuite depuis l'espace admin.

insert into public.niveaux (code, nom, ordre) values
 ('L1','Licence 1',1),('L2','Licence 2',2),('L3','Licence 3',3),('M1','Master 1',4),('M2','Master 2',5);
insert into public.semestres (numero, nom) values (1,'Semestre 1'),(2,'Semestre 2');
insert into public.types_document (code, ordre) values
 ('Cours',1),('TD',2),('TP',3),('Exercice',4),('Examen',5),('Corrigé',6),('Autre',7);

insert into public.filieres (slug, nom, code, description, ordre) values
 ('mpi','Mathématiques-Physique-Informatique','MPI','Analyse, algèbre, mécanique et programmation.',1),
 ('pc','Physique-Chimie','PC','Physique générale, chimie et travaux de laboratoire.',2),
 ('ingenierie-informatique','Ingénierie Informatique','II','Développement, réseaux, systèmes et bases de données.',3),
 ('agroforesterie','Agroforesterie','AGRO','Arbres, cultures, sols et gestion durable.',4),
 ('geographie','Géographie','GEO','Territoires, climat, cartographie et SIG.',5);
